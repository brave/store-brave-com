/*
Welcome to Keystone! This file is what keystone uses to start the app.

It looks at the default export, and expects a Keystone config object.

You can find all the config options in our docs here: https://keystonejs.com/docs/apis/config
*/

import { readFileSync } from 'node:fs';

import { config } from '@keystone-6/core';
import { PrismaPg } from '@prisma/adapter-pg';

const { DB_URL } = process.env;
const DB_CONNECTION_STRING = `postgresql://${DB_URL}/keystone`;
const IS_LOCAL_DB = ['localhost', '127.0.0.1', '[::1]'].includes(
  new URL(DB_CONNECTION_STRING).hostname
);

// CA bundle for verifying the database TLS connection, provided by the Docker image
const getDatabaseSSL = () => {
  if (IS_LOCAL_DB) return undefined;

  const caPath = process.env.DB_CA_PATH;
  if (!caPath) {
    throw new Error('DB_CA_PATH must be set when connecting to a remote database');
  }

  return { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true };
};

// Look in the schema file for how we define our lists, and how users interact with them through graphql or the Admin UI
import { lists } from './schema';

// Keystone auth is configured separately - check out the basic auth setup we are importing from our auth file.
import { withAuth, getSession } from './auth';

import type { Request, Response } from 'express';
import type { Context, TypeInfo } from './generated/keystone/types';
import { seedDB } from './seed';
import { syncStore } from './routes/syncStore';
import { purgeOldShippingDataKeys } from './utils';

export default withAuth(
  // Using the config function helps typescript guide you to the available options.
  config<TypeInfo>({
    // the db sets the database provider - we're using sqlite for the fastest startup experience
    db: {
      provider: 'postgresql',
      prismaClientOptions: () => ({
        adapter: new PrismaPg({
          connectionString: DB_CONNECTION_STRING,
          ssl: getDatabaseSSL(),
          connectionTimeoutMillis: 5_000
        })
      }),
      prismaClientPath: './prisma-client',
      onConnect: async (context) => {
        if (process.argv.includes('--seed-db')) {
          seedDB(context);
        }

        // Immediately purge shipping data keys that are 7 days old or older
        purgeOldShippingDataKeys(context);

        // Set interval to purge shipping data keys daily
        const purgeInterval = 1 * 86_400_000;
        setInterval(() => purgeOldShippingDataKeys(context), purgeInterval);
      }
    },
    // This config allows us to set up features of the Admin UI https://keystonejs.com/docs/apis/config#ui
    ui: {
      // For our starter, we check that someone has session data before letting them see the Admin UI.
      isAccessAllowed: (context) => !!context.session?.user
    },
    lists,
    getSession,
    server: {
      extendExpressApp: (app, commonContext) => {
        app.use('/rest', async (req, res, next) => {
          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            for (const inner of [value ?? []].flat()) headers.append(key, inner);
          }
          const context = await commonContext.withHeaders(headers);
          (req as typeof req & { context: Context }).context = context;

          if (!context.session?.user) {
            res.status(401).json({ message: 'Unauthorised' });
            return;
          }
          next();
        });

        app.get('/rest/sync-store', syncStore);

        app.get('/rest/keys/:keyId', async (req: Request<{ keyId: string }>, res: Response) => {
          const { context } = req as typeof req & { context: Context };
          const { keyId } = req.params;

          const validCUIDPattern = /^c[0-9a-z]{6,}$/;
          if (keyId && validCUIDPattern.test(keyId)) {
            const keyItem = await context.db.ShippingDataKey.findOne({ where: { id: keyId } });

            if (keyItem) {
              return res.json({ key: keyItem.key });
            }
          }

          res.status(400).json({ message: 'Could not find key. Please try a different ID.' });
        });
      }
    },
    telemetry: false
  })
);
