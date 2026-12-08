const PDFDocument=require('pdfkit');
const {obtenerPersonas}=require('../clients/gestionClient');
// Patrón Facade: generarReporte() es la única entrada; oculta la consulta HTTPS a Gestión,
// la validación de los datos y la composición/paginación del PDF con PDFKit.
const MARGEN=48, PIE=40; // espacio reservado abajo para "Página X de Y"
function fechaHora(){
  const zona=process.env.REPORT_TIMEZONE||'America/Bogota';
  try{return `${new Date().toLocaleString('es-CO',{timeZone:zona,dateStyle:'long',timeStyle:'short'})} (${zona})`;}
  catch(_){return new Date().toISOString();}
}
async function generarReporte(token,correo,res){
  const personas=await obtenerPersonas(token);
  const doc=new PDFDocument({size:'A4',margins:{top:MARGEN,left:MARGEN,right:MARGEN,bottom:MARGEN+PIE},bufferPages:true,
    info:{Title:'Reporte de personal',Author:'srv-reportes'}});
  res.setHeader('Content-Type','application/pdf');
  res.setHeader('Content-Disposition',`attachment; filename="reporte_personas_${new Date().toISOString().slice(0,10)}.pdf"`);
  doc.pipe(res);
  const ancho=doc.page.width-MARGEN*2;
  doc.font('Helvetica-Bold').fontSize(18).text('Reporte de personal',{align:'center'});
  doc.moveDown(.5).font('Helvetica').fontSize(10);
  doc.text(`Fecha y hora de generación: ${fechaHora()}`);
  doc.text(`Solicitado por: ${correo||'Cuenta autenticada'}`);
  doc.text(`Total de personas activas: ${personas.length}`);
  doc.moveDown();
  if(!personas.length)doc.fontSize(12).text('No hay personas registradas.');
  for(const p of personas){
    const nombre=`${p.nombre} ${p.apellido}`;
    const detalles=[`Fecha de nacimiento: ${String(p.fecha_nacimiento).slice(0,10)}   |   Edad: ${p.edad} años   |   Ciudad: ${p.ciudad}`,'Teléfonos:'];
    if(!p.telefonos?.length)detalles.push('    Sin registros');
    else p.telefonos.forEach(t=>detalles.push(`    ${t.numero} — ${t.tipo} — ${t.activo?'Activo':'Inactivo'}`));
    detalles.push('Perfiles sociales:');
    if(!p.perfiles?.length)detalles.push('    Sin registros');
    else p.perfiles.forEach(s=>detalles.push(`    ${s.redSocial}: ${s.url_perfil}`));
    const texto=detalles.join('\n');
    // Se mide con la misma fuente y tamaño con que se escribe, para no partir a una persona entre páginas.
    const alto=doc.font('Helvetica-Bold').fontSize(12).heightOfString(nombre,{width:ancho})
      +doc.font('Helvetica').fontSize(9).heightOfString(texto,{width:ancho})+14;
    const limite=doc.page.height-doc.page.margins.bottom;
    if(doc.y+alto>limite&&doc.y>doc.page.margins.top+1)doc.addPage();
    doc.font('Helvetica-Bold').fontSize(12).text(nombre,{width:ancho});
    doc.font('Helvetica').fontSize(9).text(texto,{width:ancho});
    doc.moveDown(.8);
  }
  const range=doc.bufferedPageRange();
  for(let i=range.start;i<range.start+range.count;i++){
    doc.switchToPage(i);
    const inferior=doc.page.margins.bottom;doc.page.margins.bottom=0; // escribir en el pie sin crear otra página
    doc.font('Helvetica').fontSize(8).text(`Página ${i+1} de ${range.count}`,MARGEN,doc.page.height-MARGEN-10,{width:ancho,align:'center'});
    doc.page.margins.bottom=inferior;
  }
  doc.end();
}
module.exports={generarReporte};
