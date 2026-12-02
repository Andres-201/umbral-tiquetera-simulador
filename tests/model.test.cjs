const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../dist/model.js');
const purchase=(s,extra={})=>M.createOrder(s,{eventId:'tropico',typeId:'general',quantity:1,buyer:'Persona de prueba',email:'prueba@ejemplo.test',...extra});
test('los ingresos, comisiones y netos se concilian',()=>{
 const s=M.seed(),m=M.metrics(s);
 assert.equal(m.gross,1045000);assert.equal(m.fee,52250);assert.equal(m.gross,m.fee+m.net);assert.equal(m.tickets,13);
});
test('cambiar la comisión no modifica pedidos existentes y admite una tarifa por organizador',()=>{
 const s=M.seed(),first=purchase(s);s.commission=7;
 const second=purchase(s);s.organizations.find(o=>o.id==='distrito').commission=3;
 const third=purchase(s);
 assert.deepEqual([first.fee,second.fee,third.fee],[4250,5950,2550]);
 assert.deepEqual([first.commissionRate,second.commissionRate,third.commissionRate],[5,7,3]);
});
test('no se vende sobre el aforo y una anulación libera los cupos',()=>{
 const s=M.seed(),type=s.events[0].types[0];type.capacity=3;
 const order=purchase(s);assert.equal(M.remaining(s,'tropico','general'),0);
 assert.throws(()=>purchase(s),/suficientes entradas/);M.refundOrder(s,order.id);
 assert.equal(M.remaining(s,'tropico','general'),1);assert.equal(order.tickets[0].status,'cancelled');
 assert.equal(M.checkIn(s,order.tickets[0].code,'tropico').reason,'cancelled');
});
test('el ingreso respeta el evento, rechaza códigos inexistentes y no se repite',()=>{
 const s=M.seed();assert.equal(M.checkIn(s,'UMB-DEMO-001','risas').reason,'wrong_event');
 assert.equal(M.lookupTicket(s,'UMB-DEMO-001').ticket.status,'valid');
 assert.equal(M.checkIn(s,'NO-EXISTE','tropico').reason,'not_found');
 assert.equal(M.checkIn(s,' umb-demo-001 ','tropico').ok,true);
 assert.equal(M.checkIn(s,'UMB-DEMO-001','tropico').reason,'used');assert.equal(M.metrics(s).used,1);
});
test('un evento publicado admite compras y uno oculto no admite nuevas compras',()=>{
 const s=M.seed(),e=M.createEvent(s,{orgId:'escena',name:'Nuevo encuentro',price:50000,capacity:25,city:'Ibagué',venue:'Teatro de prueba',category:'Cultura',date:'2027-02-06',time:'18:00'});
 assert.equal(e.orgId,'escena');const o=purchase(s,{eventId:e.id});assert.equal(o.total,50000);
 e.status='draft';assert.throws(()=>purchase(s,{eventId:e.id}),/no está disponible/);
});
test('pedidos anulados conservan su historial y se excluyen de los totales',()=>{
 const s=M.seed(),before=M.metrics(s),order=purchase(s);M.refundOrder(s,order.id);
 assert.deepEqual(M.metrics(s),before);assert.ok(s.orders.some(o=>o.id===order.id));
 assert.throws(()=>M.refundOrder(s,order.id),/ya está anulado/);
});
