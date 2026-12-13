/**
 * Cloudflare Worker - envia o pedido por e-mail com dois PDFs anexos:
 * 1) Pedido A4 para arquivo/conferência.
 * 2) Cupom 58 mm para impressora térmica.
 */
const DESTINATION = "comprae.shopper@gmail.com";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function ascii(value="") {
  return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^\x20-\x7E]/g,"?").replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)");
}
function wrap(value, max) {
  const words=String(value).split(/\s+/); const lines=[]; let line="";
  for(const word of words){ if((line+" "+word).trim().length>max && line){lines.push(line);line=word;} else line=(line+" "+word).trim(); }
  if(line) lines.push(line); return lines;
}
function makePdf(lines, pageWidth, pageHeight, fontSize, margin, lineGap) {
  let content="BT\n/F1 "+fontSize+" Tf\n";
  let y=pageHeight-margin;
  for(const line of lines){
    content+="1 0 0 1 "+margin+" "+y+" Tm ("+ascii(line)+") Tj\n";
    y-=lineGap;
  }
  content+="ET";
  const stream=content;
  const objects=[
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
  ];
  let pdf="%PDF-1.4\n%COMPRAE\n"; const offsets=[0];
  objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+" 0 obj\n"+obj+"\nendobj\n";});
  const xref=pdf.length; pdf+="xref\n0 "+(objects.length+1)+"\n0000000000 65535 f \n";
  for(let i=1;i<offsets.length;i++) pdf+=String(offsets[i]).padStart(10,"0")+" 00000 n \n";
  pdf+="trailer\n<< /Size "+(objects.length+1)+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF";
  return new TextEncoder().encode(pdf);
}
function toBase64(bytes) {
  let binary=""; const chunk=0x8000;
  for(let i=0;i<bytes.length;i+=chunk) binary+=String.fromCharCode(...bytes.subarray(i,i+chunk));
  return btoa(binary);
}
function buildOrderPdfs(order, orderId, items, subtotal) {
  const money=n=>Number(n).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
  const customer=[
    "COMPRAE - PEDIDO DO CLIENTE", "Pedido: "+orderId,
    "Data: "+new Date().toLocaleString("pt-BR"), "",
    "DADOS DO CLIENTE",
    "Nome: "+order.nome, "WhatsApp: "+order.telefone,
    "E-mail: "+(order.email||"Nao informado"),
    "Endereco: "+order.endereco+", "+order.numero,
    "Bairro: "+order.bairro,
    "Referencia: "+(order.referencia||"Nao informada"), "",
    "ITENS DO PEDIDO"
  ];
  for(const item of items){
    customer.push(...wrap(item.name,68));
    customer.push(`${item.qty} x ${money(item.price)} = ${money(item.qty*item.price)}`);
  }
  customer.push("", "Subtotal dos produtos: "+money(subtotal),
    "Entrega: A confirmar", "TOTAL: "+money(subtotal),
    "Pagamento: "+order.pagamento,
    "Agendamento: "+(order.agendamento||order.data_agendamento||"A combinar"),
    "Observacoes: "+(order.observacoes||"Nenhuma"), "",
    "Pedido recebido pela plataforma CompraE.",
    "Aguardar confirmacao do estabelecimento.");
  const a4=makePdf(customer,595,842,9,42,14);

  const receipt=[
    "       COMPRAE",
    "      PEDIDO",
    "------------------------------",
    "N.: "+orderId,
    "Cliente: "+order.nome,
    "WhatsApp: "+order.telefone,
    ...wrap("Endereco: "+order.endereco+", "+order.numero+" - "+order.bairro,30),
    "------------------------------",
    "PRODUTOS"
  ];
  for(const item of items){
    receipt.push(...wrap(item.name,30));
    receipt.push(`${item.qty} x ${money(item.price)}`);
    receipt.push("Total: "+money(item.qty*item.price));
  }
  receipt.push("------------------------------","Subtotal: "+money(subtotal),
    "Entrega: A confirmar","TOTAL: "+money(subtotal),
    "Pagamento: "+order.pagamento,
    ...wrap("Agendamento: "+(order.agendamento||order.data_agendamento||"A combinar"),30),
    ...wrap("Obs.: "+(order.observacoes||"Nenhuma"),30),
    "------------------------------","COMPRAE - VIA DA LOJA");
  const height=Math.max(300,receipt.length*12+55);
  const thermal=makePdf(receipt,164.4,height,8,8,12);
  return [
    {filename:`Pedido_${orderId}_A4.pdf`,content:toBase64(a4),content_type:"application/pdf"},
    {filename:`Pedido_${orderId}_58mm.pdf`,content:toBase64(thermal),content_type:"application/pdf"}
  ];
}

export default {
  async fetch(request, env) {
    const origin=env.ALLOWED_ORIGIN||"*";
    if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{
      "Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS",
      "Access-Control-Allow-Headers":"Content-Type"}});
    if(request.method!=="POST") return json({error:"Metodo nao permitido."},405);
    if(!env.RESEND_API_KEY||!env.EMAIL_FROM) return json({error:"Servico de e-mail ainda nao configurado."},503);
    let order; try{order=await request.json();}catch{return json({error:"Dados do pedido invalidos."},400);}
    const required=["nome","telefone","endereco","numero","bairro","pagamento"];
    if(required.some(k=>!String(order[k]||"").trim())) return json({error:"Preencha os campos obrigatorios."},400);
    if(!Array.isArray(order.items)||order.items.length<1||order.items.length>50) return json({error:"Carrinho invalido."},400);
    const items=order.items.map(item=>({name:String(item.name||"Produto").slice(0,120),qty:Math.max(1,Math.min(999,Number(item.qty)||1)),price:Math.max(0,Number(item.price)||0)}));
    const subtotal=items.reduce((s,i)=>s+i.qty*i.price,0);
    const orderId=`CE-${Date.now().toString().slice(-8)}`;
    const money=n=>Number(n).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
    const rows=items.map(i=>`<tr><td style="padding:9px;border-bottom:1px solid #eee">${escapeHtml(i.name)}</td><td style="padding:9px;text-align:center;border-bottom:1px solid #eee">${i.qty}</td><td style="padding:9px;text-align:right;border-bottom:1px solid #eee">${money(i.qty*i.price)}</td></tr>`).join("");
    const html=`<!doctype html><html><body style="font-family:Arial,sans-serif;color:#172b4d"><h1>Novo pedido CompraE</h1><h2>${orderId}</h2><h3>Cliente</h3><p><b>Nome:</b> ${escapeHtml(order.nome)}<br><b>WhatsApp:</b> ${escapeHtml(order.telefone)}<br><b>E-mail:</b> ${escapeHtml(order.email||"Nao informado")}<br><b>Endereco:</b> ${escapeHtml(order.endereco)}, ${escapeHtml(order.numero)} - ${escapeHtml(order.bairro)}<br><b>Referencia:</b> ${escapeHtml(order.referencia||"Nao informada")}</p><h3>Produtos</h3><table style="width:100%;border-collapse:collapse"><tr><th align="left">Produto</th><th>Qtd.</th><th align="right">Total</th></tr>${rows}</table><h2>Total dos produtos: ${money(subtotal)}</h2><p><b>Pagamento:</b> ${escapeHtml(order.pagamento)}<br><b>Observacoes:</b> ${escapeHtml(order.observacoes||"Nenhuma")}</p><p>Os arquivos PDF A4 e 58 mm estao anexados a este e-mail.</p></body></html>`;
    const attachments=buildOrderPdfs(order,orderId,items,subtotal);
    const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{
      "Authorization":`Bearer ${env.RESEND_API_KEY}`,"Content-Type":"application/json"},
      body:JSON.stringify({from:env.EMAIL_FROM,to:[DESTINATION],subject:`Pedido ${orderId} — CompraÊ`,html,attachments})});
    if(!response.ok){const detail=await response.text();return json({error:"Falha ao enviar o e-mail.",detail:detail.slice(0,400)},502);}
    return json({success:true,orderId,sentTo:DESTINATION,attachments:["A4","58mm"]});
  }
};
