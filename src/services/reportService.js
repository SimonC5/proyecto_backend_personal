const PDFDocument=require('pdfkit');
const {obtenerPersonas}=require('../clients/gestionClient');
// Patrón Facade: generarReporte() es la única entrada; oculta la consulta HTTPS a Gestión,
// la validación de los datos y la composición/paginación del PDF con PDFKit.
async function generarReporte(token,correo,res){
  const personas=await obtenerPersonas(token);
  const doc=new PDFDocument({size:'A4',margin:48,bufferPages:true});
  res.setHeader('Content-Type','application/pdf');
  res.setHeader('Content-Disposition',`attachment; filename="reporte_personas_${new Date().toISOString().slice(0,10)}.pdf"`);
  doc.pipe(res);
  doc.fontSize(18).text('Reporte de personal',{align:'center'});
  doc.moveDown(.4).fontSize(9).text(`Generado: ${new Date().toLocaleString('es-CO')}`);
  doc.text(`Solicitado por: ${correo||'Cuenta autenticada'}`);
  doc.text(`Total de personas activas: ${personas.length}`);
  doc.moveDown();
  if(!personas.length)doc.fontSize(12).text('No hay personas registradas.');
  for(const p of personas){
    const nombre=`${p.nombre} ${p.apellido}`;
    const detalles=[`Nacimiento: ${String(p.fecha_nacimiento).slice(0,10)} | Edad: ${p.edad} | Ciudad: ${p.ciudad}`,'Teléfonos:'];
    if(!p.telefonos?.length)detalles.push('  Sin registros');
    else p.telefonos.forEach(t=>detalles.push(`  ${t.numero} — ${t.tipo} — ${t.activo?'Activo':'Inactivo'}`));
    detalles.push('Perfiles sociales:');
    if(!p.perfiles?.length)detalles.push('  Sin registros');
    else p.perfiles.forEach(s=>detalles.push(`  ${s.redSocial}: ${s.url_perfil}`));
    const width=doc.page.width-doc.page.margins.left-doc.page.margins.right;
    const height=doc.heightOfString(nombre,{width,fontSize:12})+doc.heightOfString(detalles.join('\n'),{width,fontSize:9})+16;
    if(doc.y+height>doc.page.height-doc.page.margins.bottom-36)doc.addPage();
    doc.fontSize(12).text(nombre,{continued:false});
    doc.fontSize(9).text(detalles.join('\n'));
    doc.moveDown(.7);
  }
  const range=doc.bufferedPageRange();
  for(let i=range.start;i<range.start+range.count;i++){doc.switchToPage(i);doc.fontSize(8).text(`Página ${i+1} de ${range.count}`,48,770,{width:500,align:'center'});}
  doc.end();
}
module.exports={generarReporte};
