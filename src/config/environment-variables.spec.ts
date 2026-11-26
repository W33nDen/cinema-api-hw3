import { NodeEnvironment, validate } from './environment-variables';

const validEnvironment = {
  PORT: '3000',
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://127.0.0.1:27027/cinema_test',
};

describe('Environment configuration', () => {
  it('validates and converts the port while preserving the MongoDB URI', () => {
    expect(validate(validEnvironment)).toMatchObject({
      PORT: 3000,
      NODE_ENV: NodeEnvironment.Test,
      MONGODB_URI: validEnvironment.MONGODB_URI,
    });
  });

  it.each(['PORT', 'MONGODB_URI'])(
    'fails when required %s is missing',
    (key) => {
      const environment: Record<string, unknown> = { ...validEnvironment };
      delete environment[key];
      expect(() => validate(environment)).toThrow(key);
    },
  );

  it('fails when MONGODB_URI is empty', () => {
    expect(() => validate({ ...validEnvironment, MONGODB_URI: '' })).toThrow(
      'MONGODB_URI',
    );
  });

  it.each(['0', '65536', '1.5', 'abc', ''])(
    'rejects invalid PORT %j',
    (port) => {
      expect(() => validate({ ...validEnvironment, PORT: port })).toThrow(
        'PORT',
      );
    },
  );

  it.each(['development', 'production', 'test'])(
    'accepts NODE_ENV=%s',
    (mode) => {
      expect(validate({ ...validEnvironment, NODE_ENV: mode }).NODE_ENV).toBe(
        mode,
      );
    },
  );

  it('rejects an unsupported environment mode', () => {
    expect(() =>
      validate({ ...validEnvironment, NODE_ENV: 'staging' }),
    ).toThrow('NODE_ENV');
  });
});
