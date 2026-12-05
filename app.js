/*
 * SIFEI · Lógica funcional
 * ------------------------------------------------------------
 * 1. CONFIGURACIÓN Y DATOS
 * 2. FUNCIONES AUXILIARES
 * 3. PANTALLAS (LOGIN, PANEL, MOVIMIENTOS Y FONDOS)
 * 4. RENDERIZADO GENERAL
 * 5. EVENTOS (CLICS, CAMBIOS Y FORMULARIOS)
 *
 * Consejo: empieza leyendo desde CONFIGURACIÓN Y DATOS.
 */
const CLAVE_STORAGE='sifei-demo-v3';
const MES_ACTUAL=new Date().toISOString().slice(0,7);
const CLAVE_DEMO='1234',MAX_INTENTOS=5,MINUTOS_BLOQUEO=15,MAX_MB_COMPROBANTE=5;
const ROLES={tesorero:'Tesorero',pastor:'Pastor',admin:'Administrador'};
const ICONOS={panel:'▦',movs:'↕',fondos:'◈'};
// ============================================================
// 1. CONFIGURACIÓN Y DATOS INICIALES
// ============================================================
function crearDatosIniciales(){
 const f=MES_ACTUAL+'-01';
 return {fondos:[
  {id:1,nombre:'Diezmos',moneda:'USD',activo:true},
  {id:2,nombre:'Misiones',moneda:'USD',activo:true},
  {id:3,nombre:'Construcción',moneda:'USD',activo:true}],
  categorias:['Servicios','Mantenimiento','Ayuda social','Materiales'],
  movimientos:[
   {id:1,tipo:'ingreso',fondoId:1,monto:700,fecha:f,formaPago:'Efectivo'},
   {id:2,tipo:'ingreso',fondoId:2,monto:350,fecha:f,formaPago:'Transferencia'},
   {id:3,tipo:'ingreso',fondoId:3,monto:200,fecha:f,formaPago:'Pago Móvil'},
   {id:4,tipo:'egreso',fondoId:1,monto:150,fecha:f,categoria:'Servicios',archivo:'recibo-luz.pdf'},
   {id:5,tipo:'egreso',fondoId:2,monto:200,fecha:f,categoria:'Ayuda social',archivo:'factura.jpg'},
   {id:6,tipo:'egreso',fondoId:3,monto:80,fecha:f,categoria:'Materiales',archivo:'nota.png'}],
  siguienteId:10};
}
let datos;
try{datos=JSON.parse(localStorage.getItem(CLAVE_STORAGE))||crearDatosIniciales()}catch{datos=crearDatosIniciales()}
let usuario=sessionStorage.getItem('usuario'),vista='',mes=MES_ACTUAL,tipoForm='ingreso';
const $=s=>document.querySelector(s);
// ============================================================
// 2. FUNCIONES AUXILIARES
// ============================================================
function guardar(){try{localStorage.setItem(CLAVE_STORAGE,JSON.stringify(datos))}catch{}}
function escapar(t){return String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function formatoMonto(n){return Number(n||0).toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2})}
function moneda(monto,moneda='USD'){return `${formatoMonto(monto)} <small>${escapar(moneda)}</small>`}
function mostrarMensaje(t){$('#mensaje').innerHTML=`<div>${escapar(t)}</div>`;setTimeout(()=>$('#mensaje').innerHTML='',3500)}
function buscarFondo(id){return datos.fondos.find(f=>f.id==id)}
function saldoDelFondo(id,hastaMes){return datos.movimientos.filter(m=>m.fondoId==id&&(!hastaMes||m.fecha.slice(0,7)<=hastaMes)).reduce((s,m)=>s+(m.tipo==='ingreso'?m.monto:-m.monto),0)}
function menuDelRol(){if(usuario==='admin')return[['fondos','Fondos y categorías'],['panel','Panel']];if(usuario==='tesorero')return[['movs','Movimientos'],['panel','Panel']];return[['panel','Panel']]}
function opcionesSelect(lista,campoValor='id',campoTexto='nombre'){return lista.map(x=>`<option value="${escapar(x[campoValor]??x)}">${escapar(x[campoTexto]??x)}</option>`).join('')}
function encabezado(titulo,desc,extra=''){return `<div class="page-heading"><div><div class="eyebrow">SIFEI / ${ROLES[usuario]}</div><h1>${titulo}</h1><p class="page-description">${desc}</p></div>${extra}</div>`}
// ============================================================
// 3. PANTALLAS DE LA APLICACIÓN
// ============================================================
function pantallaLogin(){
 const bloqueo=JSON.parse(localStorage.getItem('bloqueo')||'{}'),bloqueado=bloqueo.hasta>Date.now();
 return `<div class="login-page"><section class="login-brand">
  <div class="brand"><div class="brand-mark">S</div><div><div class="brand-name">SIFEI</div><span class="brand-caption">FINANZAS CLARAS</span></div></div>
  <div class="eyebrow" style="color:#67C7B7">GESTIÓN FINANCIERA PARA IGLESIAS</div>
  <h1>Transparencia que fortalece la confianza.</h1>
  <p>Administra los recursos de tu comunidad con claridad, orden y responsabilidad.</p>
  <div class="login-tagline">Cada fondo, cada movimiento, con información clara y segura.</div>
 </section><section class="login-area"><div class="login-card">
  <div class="mobile-brand"><div class="brand-mark">S</div><div style="font:800 21px Manrope;color:var(--navy);padding:6px 0 0 9px">SIFEI</div></div>
  <div class="eyebrow">BIENVENIDO</div><h2>Iniciar sesión</h2><p class="muted">Ingresa con tus credenciales para continuar.</p>
  <form data-form="login">
   <div class="field"><label for="campoUsuario">Usuario o correo</label><input id="campoUsuario" autocomplete="username" placeholder="tesorero@iglesia.org" required></div>
   <div class="field"><label for="campoClave">Contraseña</label><input id="campoClave" type="password" autocomplete="current-password" placeholder="Ingresa tu contraseña" required></div>
   <div class="error" id="error" role="alert">${bloqueado?`Cuenta bloqueada por ${MINUTOS_BLOQUEO} minutos debido a varios intentos fallidos.`:''}</div>
   <button class="btn" ${bloqueado?'disabled':''}>Iniciar sesión</button>
  </form>
  <div class="login-foot">Acceso protegido · SIFEI<br>Demo: tesorero, pastor o admin · clave: <b>${CLAVE_DEMO}</b></div>
 </div></section></div>`;
}
function pantallaPanel(){
 const activos=datos.fondos.filter(f=>f.activo);
 const movs=datos.movimientos.filter(m=>m.fecha.slice(0,7)===mes);
 const ingresos=movs.filter(m=>m.tipo==='ingreso').reduce((s,m)=>s+m.monto,0);
 const egresos=movs.filter(m=>m.tipo==='egreso').reduce((s,m)=>s+m.monto,0);
 const saldo=ingresos-egresos;
 const extra=`<input class="filter" aria-label="Filtrar por mes" id="campoMes" type="month" value="${mes}" data-accion="mes">`;
 const tarjetas=activos.map(f=>{
  const ms=movs.filter(m=>m.fondoId==f.id),ing=ms.filter(m=>m.tipo==='ingreso').reduce((s,m)=>s+m.monto,0),egr=ms.filter(m=>m.tipo==='egreso').reduce((s,m)=>s+m.monto,0),s=saldoDelFondo(f.id,mes);
  return `<article class="fund-card"><div class="fund-card-head"><div class="fund-icon">◈</div><span class="badge">${s<0?'Revisar saldo':'● Activo'}</span></div><h3>${escapar(f.nombre)}</h3><div class="amount">${moneda(s,f.moneda)}</div><div class="mini-row"><span>Ingresos</span><b class="positive">${formatoMonto(ing)}</b></div><div class="mini-row"><span>Egresos</span><b class="negative">${formatoMonto(egr)}</b></div></article>`;
 }).join('');
 const recientes=[...movs].sort((a,b)=>b.id-a.id).slice(0,5).map(m=>`<tr><td>${escapar(m.fecha)}</td><td><span class="badge ${m.tipo==='egreso'?'danger':''}">${m.tipo==='ingreso'?'↑ Ingreso':'↓ Egreso'}</span></td><td>${escapar(buscarFondo(m.fondoId)?.nombre)}</td><td class="num">${formatoMonto(m.monto)}</td></tr>`).join('');
 return `${encabezado('Panel financiero','Resumen de ingresos, egresos y saldos',extra)}
 <div class="stats-grid">
  <div class="stat-card"><div class="stat-top"><span>Ingresos del mes</span><span class="stat-icon">↗</span></div><div class="stat-value">${formatoMonto(ingresos)}</div><div class="stat-note">Total registrado en el período</div></div>
  <div class="stat-card"><div class="stat-top"><span>Egresos del mes</span><span class="stat-icon">↘</span></div><div class="stat-value">${formatoMonto(egresos)}</div><div class="stat-note">Total de gastos registrados</div></div>
  <div class="stat-card"><div class="stat-top"><span>Saldo total</span><span class="stat-icon">＄</span></div><div class="stat-value">${formatoMonto(saldo)}</div><div class="stat-note">Disponible en el período · USD</div></div>
 </div>
 <section class="card"><div class="section-head"><div><h2>Saldo por fondo</h2><p class="hint">Balance disponible al cierre del período</p></div><span class="badge">● Actualizado</span></div><div class="fund-grid">${tarjetas||'<p>No hay fondos activos.</p>'}</div></section>
 <section class="card"><div class="section-head"><h2>Movimientos recientes</h2><span class="hint">Últimos 5 registros del mes</span></div><div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Fondo</th><th class="num">Monto</th></tr></thead><tbody>${recientes||'<tr><td colspan="4">No hay movimientos en este período.</td></tr>'}</tbody></table></div></section>
 ${usuario==='pastor'?'<p class="hint">ⓘ Tienes acceso de solo consulta a la información financiera.</p>':''}`;
}
function pantallaMovimientos(){
 const activos=datos.fondos.filter(f=>f.activo),esEgreso=tipoForm==='egreso';
 const filas=[...datos.movimientos].sort((a,b)=>b.id-a.id).slice(0,8).map(m=>`<tr><td>${escapar(m.fecha)}</td><td><span class="badge ${m.tipo==='egreso'?'danger':''}">${m.tipo==='ingreso'?'↑ Ingreso':'↓ Egreso'}</span></td><td>${escapar(buscarFondo(m.fondoId)?.nombre)}</td><td>${escapar(m.categoria||m.formaPago||'—')}${m.archivo?' · 📎 '+escapar(m.archivo):''}</td><td class="num">${formatoMonto(m.monto)}</td></tr>`).join('');
 return `${encabezado('Movimientos','Registra y consulta los ingresos y egresos de la iglesia')}
 <div class="tabs"><button class="btn ${!esEgreso?'active':'secondary'}" data-accion="form" data-valor="ingreso">＋ Registrar ingreso</button><button class="btn ${esEgreso?'active':'secondary'}" data-accion="form" data-valor="egreso">− Registrar egreso</button></div>
 <section class="card"><div class="section-head"><div><h2>${esEgreso?'Registrar egreso':'Registrar ingreso'}</h2><p class="hint">Completa los datos para actualizar el saldo del fondo</p></div><span class="badge">${esEgreso?'HU-02':'HU-01'}</span></div>
 <form data-form="${tipoForm}"><div class="form-grid">
  <div class="field"><label for="campoFecha">Fecha *</label><input id="campoFecha" type="date" value="${new Date().toISOString().slice(0,10)}" required></div>
  <div class="field"><label for="campoMonto">Monto *</label><input id="campoMonto" inputmode="decimal" placeholder="0,00" required></div>
  <div class="field"><label for="campoFondo">Fondo *</label><select id="campoFondo" required><option value="">Seleccionar fondo</option>${opcionesSelect(activos)}</select></div>
  ${esEgreso?`<div class="field"><label for="campoCategoria">Categoría *</label><select id="campoCategoria">${opcionesSelect(datos.categorias)}</select></div><div class="field full"><label for="campoArchivo">Adjuntar comprobante</label><input id="campoArchivo" type="file" accept=".jpg,.jpeg,.png,.pdf"><div class="hint">JPG, PNG o PDF · Máximo ${MAX_MB_COMPROBANTE} MB</div></div>`:`<div class="field"><label for="campoFormaPago">Forma de pago</label><select id="campoFormaPago"><option>Efectivo</option><option>Transferencia</option><option>Pago Móvil</option></select></div>`}
 </div><div class="notice">${esEgreso?'Si el gasto supera el saldo disponible, te avisaremos antes de confirmar.':'El saldo del fondo aumentará al guardar el ingreso.'}</div><div class="error" id="error" role="alert"></div><div class="actions"><button class="btn">${esEgreso?'Guardar egreso':'Guardar ingreso'}</button><button type="reset" class="btn secondary">Limpiar campos</button></div></form></section>
 <section class="card"><div class="section-head"><h2>Últimos movimientos</h2><span class="hint">Registros más recientes</span></div><div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Fondo</th><th>Detalle</th><th class="num">Monto</th></tr></thead><tbody>${filas||'<tr><td colspan="5">Todavía no hay movimientos.</td></tr>'}</tbody></table></div></section>`;
}
function pantallaFondos(){
 const filas=datos.fondos.map(f=>`<tr><td><b>${escapar(f.nombre)}</b></td><td>${escapar(f.moneda)}</td><td><span class="badge ${f.activo?'':'off'}">${f.activo?'● Activo':'Desactivado'}</span></td><td><div class="actions" style="margin:0"><button class="btn secondary small" data-accion="alternar" data-valor="${f.id}">${f.activo?'Desactivar':'Activar'}</button><button class="btn danger small" data-accion="eliminar" data-valor="${f.id}">Eliminar</button></div></td></tr>`).join('');
 return `${encabezado('Fondos y categorías','Administra los fondos y las categorías de gasto de la iglesia')}
 <section class="card"><div class="section-head"><div><h2>Crear fondo</h2><p class="hint">Añade una nueva cuenta o destino financiero</p></div><span class="badge">HU-03</span></div><form data-form="fondo"><div class="form-grid"><div class="field"><label for="campoNombre">Nombre del fondo *</label><input id="campoNombre" placeholder="Ej. Ofrendas" required></div><div class="field"><label for="campoMoneda">Moneda</label><select id="campoMoneda"><option>USD</option><option>Bs</option></select></div></div><div class="error" id="error" role="alert"></div><button class="btn">＋ Crear fondo</button></form></section>
 <section class="card"><div class="section-head"><h2>Fondos registrados</h2><span class="hint">${datos.fondos.length} fondos</span></div><div class="table-wrap"><table><thead><tr><th>Nombre</th><th>Moneda</th><th>Estado</th><th>Acción</th></tr></thead><tbody>${filas}</tbody></table></div></section>
 <section class="card"><h2>Categorías de gasto</h2><p class="hint">Organiza los egresos por tipo de gasto.</p><form data-form="categoria"><div class="form-grid"><div class="field"><label for="campoCategoriaNueva">Nueva categoría</label><input id="campoCategoriaNueva" placeholder="Ej. Transporte"></div></div><button class="btn secondary">＋ Agregar categoría</button></form><div class="actions">${datos.categorias.map(c=>`<span class="badge">${escapar(c)}</span>`).join('')}</div></section>`;
}
// ============================================================
// 4. RENDERIZADO: decide qué pantalla mostrar según el usuario
// ============================================================
function render(){
 if(!usuario){
  // La pantalla de acceso usa todo el ancho, sin reservar espacio para el menú.
  document.body.classList.add('login-mode');
  $('#sidebar').style.display='none';
  $('#topbar').style.display='none';
  $('.footer').style.display='none';
  $('#contenido').innerHTML=pantallaLogin();
  return;
 }

 // Al entrar, regresamos al diseño normal con menú lateral y barra superior.
 document.body.classList.remove('login-mode');
 $('#sidebar').style.display='flex';
 $('#topbar').style.display='flex';
 $('.footer').style.display='flex';
 $('#sidebar').innerHTML=`<div class="brand"><div class="brand-mark">S</div><div><div class="brand-name">SIFEI</div><span class="brand-caption">FINANZAS CLARAS</span></div></div><div class="nav-caption">MENÚ PRINCIPAL</div><nav id="menu">${menuDelRol().map(([k,t])=>`<button data-accion="ir" data-valor="${k}" ${vista===k?'aria-current="true"':''}><span class="nav-icon">${ICONOS[k]}</span>${t}</button>`).join('')}</nav><div class="sidebar-bottom"><strong>Sistema Financiero Eclesiástico</strong>Transparencia y control para tu comunidad</div>`;
 $('#topbar').innerHTML=`<div class="topbar-title">Sistema Financiero Eclesiástico Inteligente</div><div class="user-chip"><div class="avatar">${ROLES[usuario][0]}</div><div><span class="user-name">${ROLES[usuario]}</span><span class="user-role">Cuenta activa</span></div><button class="enlace" data-accion="salir">Cerrar sesión</button></div>`;
 $('#contenido').innerHTML=vista==='panel'?pantallaPanel():vista==='movs'?pantallaMovimientos():pantallaFondos();
}
// ============================================================
// 5. EVENTOS: botones, formularios y cambios
// ============================================================
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-accion]');if(!b)return;
 const a=b.dataset.accion,v=b.dataset.valor;
 if(a==='salir'){usuario=null;sessionStorage.removeItem('usuario');vista=''}
 if(a==='ir')vista=v;
 if(a==='form')tipoForm=v;
 if(a==='alternar'){const f=buscarFondo(v);if(f)f.activo=!f.activo;guardar()}
 if(a==='eliminar'){const tiene=datos.movimientos.some(m=>m.fondoId==v);if(tiene)mostrarMensaje('El fondo tiene movimientos: solo puedes desactivarlo.');else if(confirm('¿Eliminar este fondo?')){datos.fondos=datos.fondos.filter(f=>f.id!=v);guardar()}}
 render();
});
document.addEventListener('change',e=>{if(e.target.dataset.accion==='mes'){mes=e.target.value||MES_ACTUAL;render()}});
document.addEventListener('submit',e=>{
 e.preventDefault();const formulario=e.target.dataset.form,leer=id=>$('#'+id)?.value,mostrarError=t=>{const el=$('#error');if(el)el.textContent=t};
 if(formulario==='login'){
  const bloqueo=JSON.parse(localStorage.getItem('bloqueo')||'{}');if(bloqueo.hasta>Date.now())return;
  const nombre=leer('campoUsuario').trim().toLowerCase();
  // Convertimos el correo o nombre escrito a una clave interna válida.
  // Importante: guardamos 'tesorero', 'pastor' o 'admin', NO la etiqueta visible.
  const usuariosPorCorreo={
   'tesorero@iglesia.org':'tesorero',
   'pastor@iglesia.org':'pastor',
   'admin@iglesia.org':'admin'
  };
  const usuarioValido=Object.prototype.hasOwnProperty.call(ROLES,nombre)
   ? nombre
   : (usuariosPorCorreo[nombre] || null);

  if(usuarioValido && leer('campoClave')===CLAVE_DEMO){
   localStorage.removeItem('bloqueo');
   usuario=usuarioValido;
   sessionStorage.setItem('usuario',usuario);
   vista=menuDelRol()[0][0];
   render();
   return;
  }
  const intentos=(bloqueo.intentos||0)+1,nuevo=intentos>=MAX_INTENTOS?{intentos:0,hasta:Date.now()+MINUTOS_BLOQUEO*60000}:{intentos};localStorage.setItem('bloqueo',JSON.stringify(nuevo));
  mostrarError(intentos>=MAX_INTENTOS?`Cuenta bloqueada ${MINUTOS_BLOQUEO} minutos por ${MAX_INTENTOS} intentos fallidos.`:`Usuario o contraseña incorrectos. Intento ${intentos} de ${MAX_INTENTOS}.`);if(intentos>=MAX_INTENTOS)render();return;
 }
 if(formulario==='ingreso'||formulario==='egreso'){
  const monto=parseFloat((leer('campoMonto')||'').replace(',','.')),fondoId=leer('campoFondo');
  if(!fondoId)return mostrarError('Primero crea o selecciona un fondo activo.');
  if(!(monto>0))return mostrarError('Ingresa un monto mayor que cero.');
  if(!leer('campoFecha'))return mostrarError('Ingresa la fecha.');
  const mov={id:datos.siguienteId++,tipo:formulario,fondoId:Number(fondoId),monto,fecha:leer('campoFecha')};
  if(formulario==='ingreso')mov.formaPago=leer('campoFormaPago');
  else{
   mov.categoria=leer('campoCategoria');const archivo=$('#campoArchivo')?.files[0];
   if(archivo){if(!/\.(jpe?g|png|pdf)$/i.test(archivo.name))return mostrarError('Formato no válido: usa JPG, PNG o PDF.');if(archivo.size>MAX_MB_COMPROBANTE*1048576)return mostrarError(`El comprobante supera ${MAX_MB_COMPROBANTE} MB.`);mov.archivo=archivo.name}
   const saldo=saldoDelFondo(fondoId);if(monto>saldo&&!confirm(`El egreso supera el saldo disponible (${formatoMonto(saldo)}). ¿Guardar de todas formas?`))return;
  }
  datos.movimientos.push(mov);guardar();mostrarMensaje(`${formulario==='ingreso'?'Ingreso':'Egreso'} guardado correctamente.`);render();return;
 }
 if(formulario==='fondo'){
  const nombre=leer('campoNombre').trim();if(!nombre)return mostrarError('Escribe el nombre del fondo.');
  if(datos.fondos.some(f=>f.nombre.toLowerCase()===nombre.toLowerCase()))return mostrarError('Ya existe un fondo con ese nombre.');
  datos.fondos.push({id:datos.siguienteId++,nombre,moneda:leer('campoMoneda'),activo:true});guardar();mostrarMensaje('Fondo creado correctamente.');render();return;
 }
 if(formulario==='categoria'){
  const nombre=leer('campoCategoriaNueva').trim();if(nombre&&!datos.categorias.includes(nombre)){datos.categorias.push(nombre);guardar();mostrarMensaje('Categoría agregada.')}render();
 }
});
/* Mantiene los datos de demostración y permite restaurarlos desde la consola:
   localStorage.removeItem('sifei-demo-v3'); location.reload(); */
if(usuario&&!ROLES[usuario]){usuario=null;sessionStorage.removeItem('usuario')}
if(usuario)vista=menuDelRol()[0][0];
render();
