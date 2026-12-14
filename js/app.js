// CompraÊ - catálogo demonstrativo e fluxo inicial de carrinho.
const WHATSAPP_NUMBER = ""; // Opcional: DDI + DDD + número. Ex.: 5587999999999
const ORDER_RECEIVER_EMAIL = "comprae.shopper@gmail.com";

// Os produtos são carregados do bloco productCatalog no index.html.
const products = JSON.parse(document.getElementById("productCatalog").textContent);

let cart = JSON.parse(localStorage.getItem("comprae-cart") || "[]");
let activeFilter = "Todos";

const money = value => value.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const productGrid = document.getElementById("productGrid");

function saveCart(){ localStorage.setItem("comprae-cart",JSON.stringify(cart)); }
function renderProducts(){
  const term = document.getElementById("productSearch").value.trim().toLowerCase();
  const visible = products.filter(p => (activeFilter==="Todos" || p.category===activeFilter) && (p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term)));
  productGrid.innerHTML = visible.length ? visible.map(p => `
    <article class="product-card">
      <div class="product-visual"><span class="product-category">${p.category}</span>${p.image ? `<img src="${p.image}" alt="${p.name}" loading="lazy">` : p.icon}</div>
      <div class="product-info"><h3>${p.name}</h3><p>${p.description}</p><small class="product-unit">${p.weight || ""}${p.unit ? ` · Venda por ${p.unit}` : ""}</small>
        <div class="product-bottom"><strong class="product-price">${p.price == null ? "Consulte" : money(p.price)}</strong><button class="add-button" data-add="${p.id}" aria-label="Adicionar ${p.name}">+</button></div>
      </div>
    </article>`).join("") : `<p class="muted">Nenhum produto encontrado.</p>`;
}
function addToCart(id){
  const found=cart.find(item=>item.id===id);
  if(found) found.qty++; else cart.push({id,qty:1});
  saveCart(); renderCart();
}
function changeQty(id,delta){
  const item=cart.find(i=>i.id===id); if(!item)return;
  item.qty+=delta; if(item.qty<=0) cart=cart.filter(i=>i.id!==id);
  saveCart(); renderCart();
}
function getSubtotal(){return cart.reduce((sum,item)=>{const p=products.find(p=>p.id===item.id);return sum+(p && p.price != null ? p.price*item.qty : 0)},0)}
function renderCart(){
  const count=cart.reduce((sum,item)=>sum+item.qty,0);
  document.getElementById("cartCount").textContent=count;
  document.getElementById("cartSubtotal").textContent=money(getSubtotal());
  document.getElementById("checkoutTotal").textContent=money(getSubtotal());
  document.getElementById("checkoutButton").disabled=count===0;
  const container=document.getElementById("cartItems");
  if(!cart.length){container.innerHTML='<div class="empty-cart"><span>🛒</span><strong>Seu carrinho está vazio</strong><p>Adicione produtos para começar.</p></div>';return;}
  container.innerHTML=cart.map(item=>{
    const p=products.find(p=>p.id===item.id); if(!p)return "";
    return `<div class="cart-line"><div class="cart-line-icon">${p.icon}</div><div><strong>${p.name}</strong><small>${p.price == null ? "Preço a confirmar" : `${money(p.price)} / ${p.unit || "unidade"}`}</small><div class="qty-controls"><button data-qty="${p.id}" data-delta="-1">−</button><b>${item.qty}</b><button data-qty="${p.id}" data-delta="1">+</button></div></div><strong class="cart-line-total">${p.price == null ? "A confirmar" : money(p.price*item.qty)}</strong></div>`;
  }).join("");
}
function openCart(){document.getElementById("cartDrawer").classList.add("open");document.getElementById("cartOverlay").classList.add("show");document.getElementById("cartDrawer").setAttribute("aria-hidden","false")}
function closeCart(){document.getElementById("cartDrawer").classList.remove("open");document.getElementById("cartOverlay").classList.remove("show");document.getElementById("cartDrawer").setAttribute("aria-hidden","true")}
function buildOrderMessage(data){
  const lines=cart.map(item=>{
    const p=products.find(product=>product.id===item.id);
    if(!p) return "";
    return p.price == null ? `- ${p.name} (${p.weight || p.unit || "unidade"}) | Quantidade: ${item.qty} | Preço a confirmar` : `- ${p.name} (${p.weight || p.unit || "unidade"}) | ${item.qty} x ${money(p.price)} = ${money(p.price*item.qty)}`;
  }).filter(Boolean).join("\n");

  return [
    "NOVO PEDIDO — COMPRAÊ",
    "",
    `Cliente: ${data.nome}`,
    `WhatsApp: ${data.telefone}`,
    `E-mail: ${data.email || "Não informado"}`,
    `Endereço: ${data.endereco}, ${data.numero} — ${data.bairro}`,
    `Ponto de referência: ${data.referencia || "Não informado"}`,
    "",
    "PRODUTOS",
    lines,
    "",
    `Subtotal: ${money(getSubtotal())}`,
    "Entrega: a confirmar",
    `Forma de pagamento: ${data.pagamento}`,
    `Observações: ${data.observacoes || "Nenhuma"}`,
    "",
    `TOTAL DOS PRODUTOS: ${money(getSubtotal())}`,
    "",
    "Aguardar confirmação da equipe CompraÊ."
  ].join("\n");
}

productGrid.addEventListener("click",e=>{const btn=e.target.closest("[data-add]");if(btn){addToCart(Number(btn.dataset.add));btn.textContent="✓";setTimeout(()=>btn.textContent="+",700)}});
document.getElementById("filterRow").addEventListener("click",e=>{const btn=e.target.closest("[data-filter]");if(!btn)return;activeFilter=btn.dataset.filter;document.querySelectorAll(".filter-chip").forEach(b=>b.classList.toggle("active",b===btn));renderProducts()});
document.getElementById("productSearch").addEventListener("input",renderProducts);
document.querySelectorAll(".category-bubble[data-category]").forEach(btn=>btn.addEventListener("click",()=>{activeFilter=btn.dataset.category;document.querySelectorAll(".filter-chip").forEach(b=>b.classList.toggle("active",b.dataset.filter===activeFilter));document.getElementById("produtos").scrollIntoView({behavior:"smooth"});renderProducts()}));
document.getElementById("cartItems").addEventListener("click",e=>{const btn=e.target.closest("[data-qty]");if(btn)changeQty(Number(btn.dataset.qty),Number(btn.dataset.delta))});
document.getElementById("openCart").addEventListener("click",openCart);
document.getElementById("closeCart").addEventListener("click",closeCart);
document.getElementById("cartOverlay").addEventListener("click",closeCart);
document.getElementById("checkoutButton").addEventListener("click",()=>{closeCart();document.getElementById("checkoutModal").classList.add("show")});
document.getElementById("closeCheckout").addEventListener("click",()=>document.getElementById("checkoutModal").classList.remove("show"));
document.getElementById("checkoutModal").addEventListener("click",e=>{if(e.target.id==="checkoutModal")e.currentTarget.classList.remove("show")});
document.getElementById("checkoutForm").addEventListener("submit",e=>{
  e.preventDefault();
  if(!cart.length) return;

  const form=e.currentTarget;
  if(!form.reportValidity()) return;

  const data=Object.fromEntries(new FormData(form).entries());
  const subject=`Novo pedido CompraÊ — ${data.nome}`;
  const body=buildOrderMessage(data);
  const mailto=`mailto:${ORDER_RECEIVER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  // Abre o aplicativo de e-mail padrão do computador ou celular.
  // O cliente ainda precisa conferir e tocar em Enviar no aplicativo.
  window.location.href=mailto;

  alert("Seu aplicativo de e-mail será aberto com o pedido preenchido. Confira a mensagem e toque em Enviar para encaminhá-la à CompraÊ.");
});
document.getElementById("menuToggle").addEventListener("click",()=>{const nav=document.getElementById("mainNav");const open=nav.classList.toggle("open");document.getElementById("menuToggle").setAttribute("aria-expanded",String(open))});
document.querySelectorAll(".main-nav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("mainNav").classList.remove("open")));
document.getElementById("year").textContent=new Date().getFullYear();
document.getElementById("whatsappHelp").href=WHATSAPP_NUMBER?`https://wa.me/${WHATSAPP_NUMBER}`:"#";
renderProducts();renderCart();
