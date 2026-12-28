const cart=[],$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],money=n=>`NT$ ${n}`;
let toastTimer,selectedPromo="";
function showToast(message){
  const t=$("#toast");
  t.textContent=message;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove("show"),2200)
}
function cartSubtotal(){
  return cart.reduce((s,i)=>s+i.price*i.qty,0)
}
function renderCart(){
  const count=cart.reduce((s,i)=>s+i.qty,0),total=cartSubtotal();
  $("#cartCount").textContent=count;
  $("#cartItemsLabel").textContent=`${count} ${count===1?"item":"items"}`;
  $("#cartTotal").textContent=money(total);
  $("#cartItems").innerHTML=cart.length?cart.map((i,n)=>`<article class="cart-line"><img class="cart-thumb" src="${i.image}" alt="${i.name}"><div class="cart-line-info"><b>${i.name}</b><small>${i.details||"Regular recipe"}</small><small>${money(i.price)} each</small><div class="quantity-control"><button data-qty="${n}" data-change="-1" aria-label="Decrease quantity">−</button><b>${i.qty}</b><button data-qty="${n}" data-change="1" aria-label="Increase quantity">+</button><button class="remove-item" data-remove="${n}">Remove</button></div></div><b class="line-subtotal">${money(i.price*i.qty)}</b></article>`).join(""):'<p class="empty-cart">Your cart is waiting for something sweet. ♡</p>';
  $("#orderReview").hidden=true;
  $("#checkout").hidden=false
}
function openAddModal(item){
  $("#addedDrinkImage").src=item.image||"";
  $("#addedDrinkName").textContent=item.name;
  $("#addedDrinkDetails").textContent=item.details||"Regular recipe";
  $("#addedDrinkPrice").textContent=money(item.price);
  $("#addModal").hidden=false;
  document.body.classList.add("modal-open");
  $("#continueShopping").focus()
}
function closeAddModal(){
  $("#addModal").hidden=true;
  document.body.classList.remove("modal-open")
}
function addToCart(item){
  const found=cart.find(i=>i.name===item.name&&i.details===item.details);
  if(found)found.qty++;
  else cart.push({
    ...item,qty:1
  });
  renderCart();
  openAddModal(item)
}
$("#closeAddModal").addEventListener("click",closeAddModal);
$("#continueShopping").addEventListener("click",closeAddModal);
$("#viewCart").addEventListener("click",()=>{
  closeAddModal();
  openCartModal()
});
$("#addModal").addEventListener("click",e=>{
  if(e.target.id==="addModal")closeAddModal()
});
const cartPanel=$(".cart-panel");
$("#cartModal").querySelector(".cart-modal").appendChild(cartPanel);
function openCartModal(){
  $("#cartModal").hidden=false;
  document.body.classList.add("modal-open");
  renderCart();
  $("#closeCartModal").focus()
}
function closeCartModal(){
  $("#cartModal").hidden=true;
  document.body.classList.remove("modal-open")
}
$("#openCart").addEventListener("click",openCartModal);
$("#closeCartModal").addEventListener("click",closeCartModal);
$("#cartModal").addEventListener("click",e=>{
  if(e.target.id==="cartModal")closeCartModal()
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    if(!$("#addModal").hidden)closeAddModal();
    if(!$("#cartModal").hidden)closeCartModal();
    if(!$("#thankYouModal").hidden)closeThankYou()
  }
});
$$(".add-button").forEach(b=>b.addEventListener("click",()=>{
  const card=b.closest(".product-card");
  addToCart({
    name:b.dataset.name,price:+b.dataset.price,image:card.querySelector(".product-art img").src,category:card.dataset.category
  })
}));
$$(".tab").forEach(t=>t.addEventListener("click",()=>{
  $$(".tab").forEach(x=>x.classList.remove("active"));
  t.classList.add("active");
  $$(".product-card").forEach(c=>c.style.display=t.dataset.filter==="all"||c.dataset.category===t.dataset.filter?"":"none")
}));
function builderPrice(){
  const s=$("#drinkSelect"),p=+s.options[s.selectedIndex].dataset.price+$$('#order input[type="checkbox"]:checked').length*10;
  $("#builderTotal").textContent=money(p)
}
$("#drinkSelect").addEventListener("change",builderPrice);
$$('#order input[type="checkbox"]').forEach(x=>x.addEventListener("change",builderPrice));
$("#addCustom").addEventListener("click",()=>{
  const s=$("#drinkSelect"),t=$$('#order input[type="checkbox"]:checked').map(x=>x.value),p=+s.options[s.selectedIndex].dataset.price,card=$$(".product-card").find(c=>c.querySelector("h3").textContent===s.value);
  addToCart({
    name:s.value,price:p+t.length*10,image:card?card.querySelector("img").src:"",category:card?.dataset.category||"",details:$("#sugar").value+", "+$("#ice").value+(t.length?", "+t.join(", "):"")
  })
});
function changeQty(index,change){
  if(!cart[index])return;
  cart[index].qty+=change;
  if(cart[index].qty<=0)cart.splice(index,1);
  if($("#orderReview").hidden){
    renderCart()
  }
  else if(cart.length){
    renderCartContentsOnly();
    renderReview()
  }
  else{
    renderCart();
    showToast("Your cart is now empty.");
  }
}
$("#cartItems").addEventListener("click",e=>{
  const q=e.target.closest("[data-qty]"),r=e.target.closest("[data-remove]");
  if(q)changeQty(+q.dataset.qty,+q.dataset.change);
  else if(r){
    cart.splice(+r.dataset.remove,1);
    renderCart()
  }
});
const promoDefs=[{
  id:"bliss",name:"Bliss Duo",desc:"Any 2 drinks · 10% off",valid:()=>cart.reduce((s,i)=>s+i.qty,0)>=2,discount:sub=>Math.round(sub*.10)
},{
  id:"trio",name:"Tea Time Trio",desc:"Any 3 milk or fruit teas · NT$199",valid:()=>cart.reduce((s,i)=>s+i.qty,0)>=3&&cart.every(i=>i.category==="milk"||i.category==="fruit"),discount:sub=>Math.max(0,sub-199)
},{
  id:"fruit",name:"Fruit Fiesta Pack",desc:"Any 3 fruit teas · 10% off",valid:()=>cart.reduce((s,i)=>s+i.qty,0)>=3&&cart.every(i=>i.category==="fruit"),discount:sub=>Math.round(sub*.10)
},{
  id:"milk",name:"Milk Tea Happy Hour",desc:"Any 2 milk teas · 2 for NT$139",valid:()=>cart.reduce((s,i)=>s+i.qty,0)>=2&&cart.every(i=>i.category==="milk"),discount:sub=>Math.max(0,sub-139)
}];
function promoDiscount(){
  const p=promoDefs.find(x=>x.id===selectedPromo);
  return p&&p.valid()?Math.min(cartSubtotal(),p.discount(cartSubtotal())):0
}
function promoRequirement(id){
  const total=cart.reduce((s,i)=>s+i.qty,0);
  if(id==="bliss")return `Add ${Math.max(0,2-total)} more drink(s) to unlock this offer.`;
  if(id==="trio")return `Add ${Math.max(0,3-total)} more milk or fruit tea(s). This offer requires 3 eligible teas.`;
  if(id==="fruit")return `Add ${Math.max(0,3-total)} more fruit tea(s). This offer requires 3 fruit teas only.`;
  if(id==="milk")return `Add ${Math.max(0,2-total)} more milk tea(s). This offer requires 2 milk teas only.`;
  return "Add eligible drinks to unlock this offer."
}
function renderReview(){
  const count=cart.reduce((s,i)=>s+i.qty,0);
  $("#reviewItems").innerHTML=cart.map((i,n)=>`<div class="review-line"><span><b>${i.qty} × ${i.name}</b><small>${i.details||"Regular recipe"} · ${money(i.price)} each</small><span class="review-actions"><button data-review-qty="${n}" data-change="-1">−</button><button data-review-qty="${n}" data-change="1">+</button><button class="review-remove" data-review-remove="${n}">Remove</button></span></span><b>${money(i.price*i.qty)}</b></div>`).join("");
  $("#reviewPromos").innerHTML='<h5>Choose a special offer</h5><p>Tap Add to apply a promotion. You can remove it anytime.</p>'+promoDefs.map(p=>{
    const chosen=selectedPromo===p.id,valid=p.valid();
    return `<div class="promo-choice ${chosen?"promo-selected":""}"><span><b>${p.name}</b><small>${p.desc}</small><small class="promo-status">${valid?(chosen?"✓ Applied to your order.":"✓ Available — add this offer to save."):"Not available yet. "+promoRequirement(p.id)}</small></span><button type="button" class="promo-action ${chosen?"promo-remove":"promo-add"}" data-promo-action="${p.id}">${chosen?"Remove":"Add"}</button></div>`
  }).join("");
  const discount=promoDiscount(),chosen=promoDefs.find(p=>p.id===selectedPromo);
  $("#reviewSubtotal").textContent=money(cartSubtotal());
  $("#discountAmount").textContent="− "+money(discount);
  $("#reviewTotal").textContent=money(cartSubtotal()-discount);
  $("#confirmOrder").disabled=count===0;
  let note=$("#promoFeedback");
  if(!note){
    note=document.createElement("p");
    note.id="promoFeedback";
    note.className="promo-feedback";
    $("#reviewPromos").after(note)
  }
  note.textContent=chosen?(chosen.valid()?"✓ "+chosen.name+" applied. You save "+money(discount)+".":"This offer is selected but not unlocked yet. "+promoRequirement(chosen.id)):"No offer applied. Add an eligible promotion to see your savings.";
  note.classList.toggle("promo-feedback-active",!!chosen&&chosen.valid())
}
function renderCartContentsOnly(){
  const count=cart.reduce((s,i)=>s+i.qty,0);
  $("#cartCount").textContent=count;
  $("#cartItemsLabel").textContent=`${count} ${count===1?"item":"items"}`;
  $("#cartTotal").textContent=money(cartSubtotal());
  $("#cartItems").innerHTML=cart.map((i,n)=>`<article class="cart-line"><img class="cart-thumb" src="${i.image}" alt="${i.name}"><div class="cart-line-info"><b>${i.name}</b><small>${i.details||"Regular recipe"}</small><small>${money(i.price)} each</small><div class="quantity-control"><button data-qty="${n}" data-change="-1">−</button><b>${i.qty}</b><button data-qty="${n}" data-change="1">+</button><button class="remove-item" data-remove="${n}">Remove</button></div></div><b class="line-subtotal">${money(i.price*i.qty)}</b></article>`).join("");
}
function reviewOrder(){
  if(!cart.length)return showToast("Add a drink first.");
  renderReview();
  $("#orderReview").hidden=false;
  $("#checkout").hidden=true
}
$("#checkout").addEventListener("click",reviewOrder);
$("#reviewItems").addEventListener("click",e=>{
  const q=e.target.closest("[data-review-qty]"),r=e.target.closest("[data-review-remove]");
  if(q){
    changeQty(+q.dataset.reviewQty,+q.dataset.change)
  }
  else if(r){
    cart.splice(+r.dataset.reviewRemove,1);
    if(cart.length){
      renderCartContentsOnly();
      renderReview()
    }
    else{
      renderCart();
      showToast("Your cart is now empty.")
    }
  }
});
$("#reviewPromos").addEventListener("click",e=>{
  const b=e.target.closest("[data-promo-action]");
  if(!b)return;
  const id=b.dataset.promoAction;
  selectedPromo=selectedPromo===id?"":id;
  renderReview()
});
$("#backToCart").addEventListener("click",()=>{
  $("#orderReview").hidden=true;
  $("#checkout").hidden=false
});
function resetDrinkBuilder(){
  const form=$("#order");
  form.querySelector("#drinkSelect").selectedIndex=0;
  form.querySelector("#sugar").value="70% sugar";
  form.querySelector("#ice").value="Less ice";
  form.querySelectorAll("input[type=checkbox]").forEach(x=>x.checked=false);
  builderPrice()
}
$("#confirmOrder").addEventListener("click",()=>{
  if(!cart.length)return;
  cart.length=0;
  selectedPromo="";
  resetDrinkBuilder();
  renderCart();
  $("#cartModal").hidden=true;
  $("#thankYouModal").hidden=false;
  document.body.classList.add("modal-open");
  $("#closeThankYou").focus()
});
function closeThankYou(){
  $("#thankYouModal").hidden=true;
  document.body.classList.remove("modal-open")
}
$("#closeThankYou").addEventListener("click",closeThankYou);
$("#thankYouModal").addEventListener("click",e=>{
  if(e.target.id==="thankYouModal")closeThankYou()
});
$("#feedbackForm").addEventListener("submit",async e=>{
  e.preventDefault();

  const form=e.target;
  const message=$("#formMessage");
  const button=$("#feedbackSubmit");
  const formData=new FormData(form);

  message.textContent="Sending your feedback...";
  message.classList.remove("form-message-error");
  button.disabled=true;
  button.textContent="Sending...";

  try{
    const response=await fetch("https://formsubmit.co/ajax/Kevenjoynietes150@gmail.com",{
      method:"POST",
      headers:{
        "Content-Type":"application/json",
        "Accept":"application/json"
      },
      body:JSON.stringify({
        name:formData.get("name"),
        email:formData.get("email"),
        message:formData.get("message"),
        _subject:"New Boba Bliss customer feedback",
        _template:"table",
        _honey:formData.get("_honey")
      })
    });

    const result=await response.json();

    if(!response.ok||result.success===false||result.success==="false"){
      throw new Error(result.message||"The feedback could not be sent.");
    }

    message.textContent="Thank you! Your feedback was sent successfully. ♡";
    form.reset();
  }
  catch(error){
    message.textContent="Sorry, we couldn't send your feedback. Please try again in a moment.";
    message.classList.add("form-message-error");
  }
  finally{
    button.disabled=false;
    button.textContent="Send feedback →";
  }
});
$("#menuToggle").addEventListener("click",()=>$("#mainNav").classList.toggle("open"));
$$("nav a").forEach(a=>a.addEventListener("click",()=>$("#mainNav").classList.remove("open")));
const sections=$$("main section[id]"),observer=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting){
    const a=$(`nav a[href="#${e.target.id}"]`);
    if(a){
      $$("nav a").forEach(x=>x.classList.remove("active"));
      a.classList.add("active");
      document.title=a.textContent+" | Boba Bliss"
    }
  }
}),{
  rootMargin:"-35% 0px -55% 0px"
});
sections.forEach(s=>observer.observe(s));
$("#year").textContent=new Date().getFullYear();
renderCart();
