// Entidad Persona: los campos son privados (#) y solo se exponen validados mediante values().
const v=require('../services/validation');
class Person {
  #nombre; #apellido; #fecha; #ciudad;
  constructor(d){d=v.object(d);v.onlyFields(d,['nombre','apellido','fecha_nacimiento','ciudad']);
    this.#nombre=v.text(d.nombre,'nombre',80);this.#apellido=v.text(d.apellido,'apellido',80);
    this.#fecha=v.date(d.fecha_nacimiento);this.#ciudad=v.text(d.ciudad,'ciudad',100);}
  values(){return [this.#nombre,this.#apellido,this.#fecha,this.#ciudad];}
}
module.exports={Person};
