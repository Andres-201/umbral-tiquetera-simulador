(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.UmbralModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const uid = () => globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2));
  const eventById = (s,id) => s.events.find(e=>e.id===id);
  const organization = (s,id) => s.organizations.find(o=>o.id===id);
  function rateFor(s, orgId) { return organization(s,orgId)?.commission ?? s.commission; }
  function remaining(s,eventId,typeId) {
    const type=eventById(s,eventId)?.types.find(t=>t.id===typeId);
    if(!type) return 0;
    const sold=s.orders.filter(o=>o.eventId===eventId && o.typeId===typeId && o.status==='approved').reduce((n,o)=>n+o.quantity,0);
    return Math.max(0,type.capacity-sold);
  }
  function createOrder(s,input) {
    const event=eventById(s,input.eventId);
    const type=event?.types.find(t=>t.id===input.typeId);
    if(!event || event.status!=='published' || !type) throw Error('Esta entrada no está disponible.');
    const quantity=Number(input.quantity);
    if(!Number.isInteger(quantity)||quantity<1||quantity>6) throw Error('Selecciona entre 1 y 6 entradas.');
    if(quantity>remaining(s,event.id,type.id)) throw Error('Ya no quedan suficientes entradas para esta compra.');
    const buyer=String(input.buyer||'').trim(), email=String(input.email||'').trim();
    if(buyer.length<2||!/^\S+@\S+\.\S+$/.test(email)) throw Error('Completa el nombre y un correo válido.');
    const rate=rateFor(s,event.orgId);
    if(!Number.isFinite(rate)||rate<0||rate>30) throw Error('La comisión debe estar entre 0 y 30 %.');
    const total=type.price*quantity, fee=Math.round(total*rate/100);
    const order={id:input.id||('PED-'+uid().slice(0,8).toUpperCase()),eventId:event.id,orgId:event.orgId,typeId:type.id,typeName:type.name,quantity,buyer,email,total,commissionRate:rate,fee,net:total-fee,gatewayFee:null,status:'approved',mine:!!input.mine,createdAt:input.createdAt||new Date().toISOString(),tickets:[]};
    for(let i=0;i<quantity;i++) order.tickets.push({code:input.codes?.[i]||('UMB-'+uid().replaceAll('-','').slice(0,12).toUpperCase()),status:'valid',usedAt:null});
    s.orders.unshift(order);
    return order;
  }
  function lookupTicket(s,code) {
    const normalized=String(code||'').trim().toUpperCase();
    for(const order of s.orders) {
      const ticket=order.tickets.find(t=>t.code===normalized);
      if(ticket) return {order,ticket,event:eventById(s,order.eventId)};
    }
    return null;
  }
  function checkIn(s,code,eventId) {
    const found=lookupTicket(s,code);
    if(!found) return {ok:false,reason:'not_found',message:'Código no encontrado',detail:'Revisa el código e inténtalo de nuevo.'};
    if(found.order.eventId!==eventId) return {ok:false,reason:'wrong_event',message:'Pertenece a otro evento',detail:'Selecciona el evento correcto antes de validar.'};
    if(found.order.status!=='approved'||found.ticket.status==='cancelled') return {ok:false,reason:'cancelled',message:'Entrada anulada',detail:'Esta compra fue anulada en el simulador.'};
    if(found.ticket.status==='used') return {ok:false,reason:'used',message:'Esta entrada ya fue utilizada',detail:'El primer ingreso ya está registrado.',...found};
    found.ticket.status='used'; found.ticket.usedAt=new Date().toISOString();
    return {ok:true,message:'Ingreso autorizado',detail:found.order.buyer+' · '+found.order.typeName,...found};
  }
  function refundOrder(s,id) {
    const order=s.orders.find(o=>o.id===id);
    if(!order) throw Error('No se encontró el pedido.');
    if(order.status!=='approved') throw Error('Este pedido ya está anulado.');
    order.status='refunded'; order.tickets.forEach(t=>t.status='cancelled');
    return order;
  }
  function metrics(s,orgId) {
    const orders=s.orders.filter(o=>o.status==='approved'&&(!orgId||o.orgId===orgId));
    return {orders:orders.length,tickets:orders.reduce((n,o)=>n+o.quantity,0),gross:orders.reduce((n,o)=>n+o.total,0),fee:orders.reduce((n,o)=>n+o.fee,0),net:orders.reduce((n,o)=>n+o.net,0),used:orders.reduce((n,o)=>n+o.tickets.filter(t=>t.status==='used').length,0)};
  }
  function createEvent(s,input) {
    if(!organization(s,input.orgId)) throw Error('Organizador no encontrado.');
    const name=String(input.name||'').trim(), price=Number(input.price),capacity=Number(input.capacity);
    if(name.length<4) throw Error('Escribe un nombre de al menos 4 caracteres.');
    if(!Number.isFinite(price)||!Number.isInteger(price)||price<1000) throw Error('El precio debe ser un valor entero de al menos $1.000.');
    if(!Number.isInteger(capacity)||capacity<1||capacity>100000) throw Error('El cupo debe estar entre 1 y 100.000 entradas.');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(input.date)||!/^\d{2}:\d{2}$/.test(input.time)) throw Error('Completa la fecha y la hora.');
    const city=String(input.city||'').trim(),venue=String(input.venue||'').trim();
    if(!city||!venue) throw Error('Completa la ciudad y el lugar.');
    const category=['Música','Cultura','Experiencias','Negocios'].includes(input.category)?input.category:'Música';
    const covers={'Música':'musica.jpg','Cultura':'teatro.jpg','Experiencias':'naturaleza.jpg','Negocios':'encuentro.jpg'};
    const event={id:'evt-'+uid().slice(0,8),orgId:input.orgId,name,date:input.date,time:input.time,city,venue,category,image:covers[category],tag:'Nuevo evento',status:'published',description:String(input.description||'Un nuevo encuentro para vivir y compartir.').trim(),types:[{id:'general',name:'General',price,capacity}]};
    s.events.push(event); return event;
  }
  function seed() {
    const s={version:1,commission:5,organizations:[{id:'distrito',name:'Distrito Vivo',initials:'DV',commission:null,city:'Bogotá',color:'#d9eaa5'},{id:'escena',name:'Escena Central',initials:'EC',commission:null,city:'Ibagué',color:'#e7d6fb'},{id:'origen',name:'Origen Experiencias',initials:'OE',commission:null,city:'Medellín',color:'#f9dfbe'}],events:[
      {id:'tropico',orgId:'distrito',name:'Noches del Trópico',date:'2026-12-18',time:'18:00',city:'Bogotá',venue:'Parque del Encuentro',category:'Música',image:'concierto.jpg',tag:'El plan de diciembre',status:'published',description:'Una noche al aire libre, música en vivo y esas canciones que se cantan con los amigos. Tres escenarios, propuestas locales y una experiencia para recordar. Evento ficticio creado para explorar el simulador.',types:[{id:'general',name:'General',price:85000,capacity:600},{id:'vip',name:'VIP',price:165000,capacity:120}]},
      {id:'risas',orgId:'escena',name:'Una noche de risas',date:'2026-12-20',time:'19:30',city:'Ibagué',venue:'Teatro Horizonte',category:'Cultura',image:'teatro.jpg',tag:'Pocos planes se disfrutan tanto',status:'published',description:'Humor, historias cotidianas y una noche para desconectarse. Disfruta una función de comedia en un espacio cercano e íntimo. Evento ficticio de demostración.',types:[{id:'general',name:'General',price:55000,capacity:180},{id:'preferencial',name:'Preferencial',price:85000,capacity:60}]},
      {id:'mesa',orgId:'origen',name:'La mesa compartida',date:'2026-12-22',time:'19:00',city:'Medellín',venue:'Casa Origen',category:'Experiencias',image:'gastronomia.jpg',tag:'Sabores que conectan',status:'published',description:'Un recorrido por los sabores locales, una mesa larga y nuevas conversaciones. Experiencia gastronómica de demostración con un menú de temporada.',types:[{id:'general',name:'Experiencia completa',price:120000,capacity:40}]},
      {id:'bosque',orgId:'origen',name:'Volver al bosque',date:'2027-01-09',time:'07:00',city:'Ibagué',venue:'Reserva del Amanecer',category:'Experiencias',image:'naturaleza.jpg',tag:'Respira. Camina. Conecta.',status:'published',description:'Una caminata guiada para bajar el ritmo y reencontrarse con la naturaleza. Un plan para compartir entre montañas y caminos verdes. Experiencia ficticia de demostración.',types:[{id:'general',name:'Caminata guiada',price:45000,capacity:35}]},
      {id:'conecta',orgId:'distrito',name:'Conecta: ideas que mueven',date:'2027-01-16',time:'09:00',city:'Bogotá',venue:'Centro Creativo Norte',category:'Negocios',image:'encuentro.jpg',tag:'Conversa con el futuro',status:'published',description:'Un encuentro de personas que construyen, emprenden y comparten ideas. Conversaciones, talleres y conexiones en una jornada diseñada para inspirarte. Evento ficticio de demostración.',types:[{id:'general',name:'Acceso completo',price:95000,capacity:250}]},
      {id:'sesiones',orgId:'escena',name:'Sesiones bajo las estrellas',date:'2027-01-23',time:'18:30',city:'Medellín',venue:'Terraza Mirador',category:'Música',image:'musica.jpg',tag:'Una ciudad. Mil canciones.',status:'published',description:'Un formato íntimo de música en vivo con vista a la ciudad. Conoce nuevas propuestas musicales y disfruta de una noche distinta. Evento ficticio de demostración.',types:[{id:'general',name:'General',price:65000,capacity:160}]}
    ],orders:[]};
    const samples=[
      ['PED-1001','tropico','general',2,'Andrea Rojas','andrea@ejemplo.test',true,['UMB-DEMO-001','UMB-DEMO-002']],
      ['PED-1002','tropico','vip',1,'Daniel Torres','daniel@ejemplo.test',false,['UMB-DEMO-003']],
      ['PED-1003','risas','general',2,'Laura Méndez','laura@ejemplo.test',false,['UMB-DEMO-004','UMB-DEMO-005']],
      ['PED-1004','mesa','general',2,'Mateo Díaz','mateo@ejemplo.test',false,['UMB-DEMO-006','UMB-DEMO-007']],
      ['PED-1005','bosque','general',3,'Camila Pérez','camila@ejemplo.test',false,['UMB-DEMO-008','UMB-DEMO-009','UMB-DEMO-010']],
      ['PED-1006','conecta','general',1,'Santiago Ruiz','santiago@ejemplo.test',false,['UMB-DEMO-011']],
      ['PED-1007','sesiones','general',2,'Valentina Gil','valentina@ejemplo.test',false,['UMB-DEMO-012','UMB-DEMO-013']]
    ];
    samples.forEach((v,i)=>createOrder(s,{id:v[0],eventId:v[1],typeId:v[2],quantity:v[3],buyer:v[4],email:v[5],mine:v[6],codes:v[7],createdAt:'2026-12-02T'+String(9+i).padStart(2,'0')+':15:00-05:00'}));
    return s;
  }
  return {seed,remaining,createOrder,lookupTicket,checkIn,refundOrder,metrics,createEvent,eventById,organization,rateFor};
});
