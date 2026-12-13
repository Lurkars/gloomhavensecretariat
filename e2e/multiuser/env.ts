// the released versions the current code has to stay compatible with
export const SERVER_RELEASE = process.env['GHS_SERVER_RELEASE'] || 'v1.4.0';
export const CLIENT_RELEASE = process.env['GHS_CLIENT_RELEASE'] || 'v1.4.0';

export const SERVER_PORT = Number(process.env['GHS_SERVER_PORT'] || 8099);
export const RELEASE_SERVER_PORT = Number(process.env['GHS_RELEASE_SERVER_PORT'] || 8098);
export const CLIENT_PORT = Number(process.env['GHS_CLIENT_PORT'] || 4321);
export const RELEASE_CLIENT_PORT = Number(process.env['GHS_RELEASE_CLIENT_PORT'] || 4322);
