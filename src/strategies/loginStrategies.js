// Patrón Strategy: cada método de ingreso (correo, Google, Facebook) implementa la misma
// interfaz `authenticate(credenciales)` y devuelve una identidad normalizada. El servicio de
// autenticación no conoce los detalles de cada proveedor: solo pide la estrategia a la fábrica.
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const { getPool } = require('../db');

const strategyError = (status, publicMessage) => Object.assign(new Error(publicMessage), { status, publicMessage, detalles: [] });

class LoginStrategy {
  /** @returns {Promise<object>} identidad autenticada */
  async authenticate(_credenciales) { throw new Error('authenticate() no implementado'); }
}

class EmailLoginStrategy extends LoginStrategy {
  async authenticate({ correo, password }) {
    const { rows } = await getPool().query('SELECT id,nombre,correo,password_hash,verificado FROM authentication.accounts WHERE correo=$1', [correo]);
    const account = rows[0];
    if (!account || !account.password_hash || !(await bcrypt.compare(password, account.password_hash)))
      throw strategyError(401, 'Correo o contraseña incorrectos');
    if (!account.verificado) throw strategyError(403, 'Debe verificar su correo');
    return { id: account.id, correo: account.correo };
  }
}

/** Base para proveedores OAuth 2.0: construye la URL de autorización y canjea el código. */
class OAuthLoginStrategy extends LoginStrategy {
  constructor(provider) { super(); this.provider = provider; }
  get config() {
    const c = this.readConfig();
    if (!c.clientId || !c.clientSecret || !c.callbackUrl)
      throw strategyError(503, `OAuth de ${this.provider} no está configurado`);
    return c;
  }
}

class GoogleLoginStrategy extends OAuthLoginStrategy {
  constructor() { super('google'); }
  readConfig() {
    return { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, callbackUrl: process.env.GOOGLE_CALLBACK_URL };
  }
  client() { const c = this.config; return new OAuth2Client(c.clientId, c.clientSecret, c.callbackUrl); }
  authorizationUrl(state) {
    return this.client().generateAuthUrl({ access_type: 'online', scope: ['openid', 'email', 'profile'], state, prompt: 'select_account' });
  }
  async authenticate({ code }) {
    const client = this.client();
    let tokens;
    try {
      ({ tokens } = await client.getToken(code));
    } catch (error) {
      if (error?.response?.status === 401 || error?.response?.data?.error === 'invalid_client')
        throw strategyError(401, 'Google rechazó las credenciales OAuth. Revisa el Client Secret configurado');
      throw strategyError(401, 'Google rechazó el código de autorización');
    }
    if (!tokens.id_token) throw strategyError(401, 'Google no devolvió un token de identidad');
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: this.config.clientId });
    const profile = ticket.getPayload();
    if (!profile?.sub || !profile.email || !profile.email_verified)
      throw strategyError(401, 'La cuenta de Google no tiene un correo verificado');
    return { providerId: profile.sub, correo: profile.email, nombre: profile.name || profile.email };
  }
}

class FacebookLoginStrategy extends OAuthLoginStrategy {
  constructor() { super('facebook'); }
  readConfig() {
    return { clientId: process.env.FACEBOOK_APP_ID, clientSecret: process.env.FACEBOOK_APP_SECRET, callbackUrl: process.env.FACEBOOK_CALLBACK_URL };
  }
  get version() { return process.env.FACEBOOK_GRAPH_VERSION || 'v24.0'; }
  authorizationUrl(state) {
    const c = this.config;
    const url = new URL(`https://www.facebook.com/${this.version}/dialog/oauth`);
    url.search = new URLSearchParams({ client_id: c.clientId, redirect_uri: c.callbackUrl, state, scope: 'email,public_profile' }).toString();
    return url.toString();
  }
  async authenticate({ code }) {
    const c = this.config;
    const tokenUrl = new URL(`https://graph.facebook.com/${this.version}/oauth/access_token`);
    tokenUrl.search = new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, redirect_uri: c.callbackUrl, code }).toString();
    const tokenResponse = await fetch(tokenUrl, { signal: AbortSignal.timeout(10000) });
    const tokenData = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || !tokenData.access_token) throw strategyError(401, 'Facebook rechazó el código de autorización');
    const profileUrl = new URL(`https://graph.facebook.com/${this.version}/me`);
    profileUrl.search = new URLSearchParams({ fields: 'id,name,email', access_token: tokenData.access_token }).toString();
    const profileResponse = await fetch(profileUrl, { signal: AbortSignal.timeout(10000) });
    const profile = await profileResponse.json().catch(() => ({}));
    if (!profileResponse.ok || !profile.id) throw strategyError(401, 'Facebook no devolvió el perfil del usuario');
    // Cuentas de Facebook registradas con teléfono no entregan correo: no se crea la cuenta.
    if (!profile.email)
      throw strategyError(422, 'Tu cuenta de Facebook no comparte un correo. Usa otro método de ingreso o registra un correo en Facebook.');
    return { providerId: profile.id, correo: profile.email, nombre: profile.name || profile.email };
  }
}

class LoginStrategyFactory {
  static #registry = { email: EmailLoginStrategy, google: GoogleLoginStrategy, facebook: FacebookLoginStrategy };
  static create(type) {
    const Strategy = LoginStrategyFactory.#registry[type];
    if (!Strategy) throw strategyError(400, 'Método de ingreso no disponible');
    return new Strategy();
  }
  static isOAuth(type) { return type === 'google' || type === 'facebook'; }
}

module.exports = { LoginStrategyFactory, LoginStrategy, EmailLoginStrategy, GoogleLoginStrategy, FacebookLoginStrategy };
