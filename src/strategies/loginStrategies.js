// Strategy: cada método de ingreso implementa la misma operación de autenticación.
const bcrypt = require('bcryptjs');
const { getPool } = require('../db');
class EmailLoginStrategy {
  async authenticate({correo,password}) {
    const {rows} = await getPool().query('SELECT id,nombre,correo,password_hash,verificado FROM authentication.accounts WHERE correo=$1',[correo]);
    const account = rows[0];
    if (!account || !account.password_hash || !(await bcrypt.compare(password, account.password_hash)))
      throw Object.assign(new Error('Credenciales incorrectas'),{status:401,publicMessage:'Correo o contraseña incorrectos'});
    if (!account.verificado) throw Object.assign(new Error('Cuenta sin verificar'),{status:403,publicMessage:'Debe verificar su correo'});
    return account;
  }
}
class LoginStrategyFactory {
  static create(type) {
    if (type === 'email') return new EmailLoginStrategy();
    throw Object.assign(new Error('Método de ingreso no disponible'),{status:400,publicMessage:'Método de ingreso no disponible'});
  }
}
module.exports = {LoginStrategyFactory};
