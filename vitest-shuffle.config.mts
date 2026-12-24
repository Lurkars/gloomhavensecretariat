export default {
  test: {
    sequence: {
      shuffle: { files: true, tests: true },
      seed: process.env['SHUFFLE_SEED'] ? Number(process.env['SHUFFLE_SEED']) : Date.now()
    }
  }
};
