import assert from 'node:assert/strict';
import test from 'node:test';
import { enforceProductionDatabaseTls } from '../database-security.mjs';

test('production only accepts PostgreSQL URLs with a single verify-full mode', () => {
  assert.doesNotThrow(() => enforceProductionDatabaseTls(
    'postgresql://db.example/show_na_mao?sslmode=verify-full',
    'production',
  ));

  for (const connectionString of [
    '',
    'not-a-database-url',
    'postgresql://db.example/show_na_mao',
    'postgresql://db.example/show_na_mao?sslmode=require',
    'postgresql://db.example/show_na_mao?sslmode=no-verify',
    'postgresql://db.example/show_na_mao?sslmode=verify-full&sslmode=no-verify',
    'mysql://db.example/show_na_mao?sslmode=verify-full',
  ]) {
    assert.throws(
      () => enforceProductionDatabaseTls(connectionString, 'production'),
      /sslmode=verify-full/,
    );
  }
});

test('development keeps local database configuration behavior', () => {
  assert.doesNotThrow(() => enforceProductionDatabaseTls(
    'postgresql://db.example/show_na_mao?sslmode=no-verify',
    'development',
  ));
});
