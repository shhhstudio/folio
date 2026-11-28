type Line = {id:string;quantity:number};
type Cart = {requestId:string;lines:Line[]};
type CartItem = {id:string;title:string;option:string};
type CheckoutResult = {url?:string;status?:string;error?:string;retryWithNewId?:boolean};
class CheckoutError extends Error {
  constructor(message:string,readonly retryWithNewId=false){super(message);}
}

const cartKey='folio-shop-cart';
const pendingKey='folio-shop-checkout';
const maxQuantity=20;
const maxLines=25;
const checkoutPath='/.netlify/functions/folio-checkout';
const storageGet=(storage:Storage,key:string)=>{try{return storage.getItem(key)}catch{return null}};
const storageSet=(storage:Storage,key:string,value:string)=>{try{storage.setItem(key,value)}catch{}};

function readCart(storage:Storage,key:string):Cart|null {
  try {
    const raw=storageGet(storage,key);
    if(!raw)return null;
    const cart=JSON.parse(raw);
    if(!cart||typeof cart.requestId!=='string'||!Array.isArray(cart.lines))return null;
    const seen=new Set<string>();
    const lines=cart.lines.slice(0,maxLines).filter((line:Line)=>{
      if(!line||typeof line.id!=='string'||!/^price_[a-zA-Z0-9]+$/.test(line.id)||seen.has(line.id)
        ||!Number.isInteger(line.quantity)||line.quantity<1||line.quantity>maxQuantity)return false;
      seen.add(line.id);
      return true;
    });
    return {requestId:cart.requestId,lines};
  } catch {
    return null;
  }
}

async function post(payload:object):Promise<CheckoutResult> {
  const response=await fetch(checkoutPath,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
  });
  const result=await response.json() as CheckoutResult;
  if(!response.ok)throw new CheckoutError(result.error||'Checkout is unavailable.',result.retryWithNewId);
  return result;
}

function node<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string) {
  const element=document.createElement(tag);
  if(text)element.textContent=text;
  return element;
}

async function start() {
  const cartDialog=document.querySelector<HTMLDialogElement>('[data-cart]');
  if(!cartDialog)return;
  const dialog=cartDialog;
  const list=dialog.querySelector<HTMLUListElement>('[data-cart-items]')!;
  const message=dialog.querySelector<HTMLElement>('[data-cart-error]')!;
  const note=document.querySelector<HTMLElement>('[data-cart-notice]')!;
  const checkout=dialog.querySelector<HTMLButtonElement>('[data-cart-checkout]')!;
  const actions=dialog.querySelector<HTMLElement>('[data-cart-actions]')!;
  const empty=dialog.querySelector<HTMLElement>('[data-cart-empty]')!;
  const response=await fetch('/folio-assets/shop.json');
  if(!response.ok)throw Error('The shop catalog could not be loaded.');
  const catalog=await response.json() as CartItem[];
  const items=new Map(catalog.map(item=>[item.id,item]));
  let cart=readCart(localStorage,cartKey)??{requestId:crypto.randomUUID(),lines:[]};
  let redirecting=false;

  const report=(text='')=>{message.textContent=text;message.hidden=!text;};
  const notice=(text:string)=>{note.textContent=text;note.hidden=false;};
  const persist=(lines:Line[])=>{
    cart={requestId:crypto.randomUUID(),lines};
    storageSet(localStorage,cartKey,JSON.stringify(cart));
  };

  function render() {
    const count=cart.lines.reduce((sum,line)=>sum+line.quantity,0);
    document.querySelectorAll('[data-cart-count]').forEach(element=>{element.textContent=String(count)});
    empty.hidden=count>0;
    actions.hidden=count===0;
    list.replaceChildren();
    for(const {id,quantity} of cart.lines) {
      const item=items.get(id);
      if(!item)continue;
      const row=node('li');
      const name=node('div');
      name.append(node('strong',item.title));
      if(item.option)name.append(node('small',item.option));
      const label=node('label');
      const input=node('input');
      input.type='number';
      input.min='1';
      input.max=String(maxQuantity);
      input.value=String(quantity);
      input.setAttribute('aria-label','Quantity for '+item.title+(item.option?', '+item.option:''));
      label.append(input);
      input.addEventListener('change',()=>{
        if(!input.value||!input.checkValidity()){input.value=String(quantity);return;}
        const current=(readCart(localStorage,cartKey)??cart).lines;
        persist(current.map(line=>line.id===id?{id,quantity:Number(input.value)}:line));
        report();
        render();
        list.querySelectorAll('input')[cart.lines.findIndex(line=>line.id===id)]?.focus();
      });
      const remove=node('button','×');
      remove.type='button';
      remove.setAttribute('aria-label','Remove '+item.title+(item.option?', '+item.option:''));
      remove.addEventListener('click',()=>{
        const current=(readCart(localStorage,cartKey)??cart).lines;
        persist(current.filter(line=>line.id!==id));
        report();
        render();
        (list.querySelector<HTMLButtonElement>('li button')??dialog.querySelector<HTMLButtonElement>('[aria-label="Close cart"]'))?.focus();
      });
      row.append(name,label,remove);
      list.append(row);
    }
  }

  function reconcile() {
    cart=readCart(localStorage,cartKey)??cart;
    const lines=cart.lines.filter(line=>items.has(line.id));
    if(lines.length!==cart.lines.length){
      persist(lines);
      report('A product changed or is no longer available and was removed from your cart.');
    }
    render();
  }

  document.querySelectorAll<HTMLElement>('[data-cart-open],[data-shop-enable],form[data-add-to-cart][hidden]')
    .forEach(element=>{element.hidden=false});
  document.querySelectorAll<HTMLElement>('[data-cart-open]').forEach(button=>button.addEventListener('click',()=>{
    reconcile();
    if(!dialog.open)dialog.showModal();
  }));
  document.addEventListener('submit',event=>{
    const form=event.target;
    if(!(form instanceof HTMLFormElement)||!form.matches('[data-add-to-cart]'))return;
    event.preventDefault();
    const data=new FormData(form);
    const id=String(data.get('variant')||'');
    const quantity=Number(data.get('quantity')??1);
    if(!items.has(id)||!Number.isInteger(quantity)||quantity<1||quantity>maxQuantity)return;
    reconcile();
    const current=cart.lines.find(line=>line.id===id);
    if(!current&&cart.lines.length===maxLines)report('Your cart is full. Remove an item to add another.');
    else if((current?.quantity||0)+quantity>maxQuantity)report('You can add up to 20 of each option.');
    else {
      report();
      persist(current?cart.lines.map(line=>line.id===id?{id,quantity:line.quantity+quantity}:line):[...cart.lines,{id,quantity}]);
    }
    render();
    if(!dialog.open)dialog.showModal();
  });
  checkout.addEventListener('click',async()=>{
    if(redirecting)return;
    reconcile();
    if(!cart.lines.length)return;
    redirecting=true;
    checkout.disabled=true;
    report();
    try {
      const pending=cart;
      const result=await post({action:'checkout',...pending});
      if(!result.url || new URL(result.url).protocol!=='https:')throw Error('Checkout is unavailable.');
      storageSet(sessionStorage,pendingKey,JSON.stringify(pending));
      location.assign(result.url);
    } catch (error) {
      if(error instanceof CheckoutError&&error.retryWithNewId)persist((readCart(localStorage,cartKey)??cart).lines);
      report(error instanceof Error ? error.message : 'Checkout is unavailable.');
      redirecting=false;
      checkout.disabled=false;
    }
  });

  const url=new URL(location.href);
  const selected=url.searchParams.get('variant');
  document.querySelectorAll<HTMLInputElement>('input[type="radio"][name="variant"]').forEach(input=>{
    if(input.value===selected)input.checked=true;
  });
  const returned=url.searchParams.get('checkout');
  if(returned==='cancel') {
    notice('Checkout was cancelled. Your cart is still here.');
    url.searchParams.delete('checkout');
    history.replaceState(null,'',url);
  } else if(returned==='success') {
    const pending=readCart(sessionStorage,pendingKey);
    const sessionId=url.searchParams.get('session_id');
    if(pending&&sessionId) {
      try {
        const {status}=await post({action:'status',requestId:pending.requestId,sessionId});
        if(status==='paid') {
          const current=readCart(localStorage,cartKey)??cart;
          const purchased=new Map(pending.lines.map(line=>[line.id,line.quantity]));
          persist(current.lines.map(line=>({...line,quantity:line.quantity-(purchased.get(line.id)||0)})).filter(line=>line.quantity>0));
          storageSet(sessionStorage,pendingKey,'');
          notice('Payment confirmed. Contact the shop if you need a copy of your receipt.');
          url.searchParams.delete('checkout');
          url.searchParams.delete('session_id');
          history.replaceState(null,'',url);
        } else if(status==='expired'){
          notice('Checkout expired. Your cart is still here.');
          storageSet(sessionStorage,pendingKey,'');
          url.searchParams.delete('checkout');
          url.searchParams.delete('session_id');
          history.replaceState(null,'',url);
        } else notice('Your payment is awaiting confirmation. Refresh this page to check again.');
      } catch {
        notice('We could not verify payment here. Check your email or contact the shop before trying again.');
      }
    } else notice('You returned from checkout. Contact the shop if you need to verify your payment.');
  }
  window.addEventListener('storage',event=>{if(event.key===cartKey)reconcile()});
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return;
    redirecting=false;
    checkout.disabled=false;
    reconcile();
  });
  reconcile();
}
void start().catch(()=>{
  const note=document.querySelector<HTMLElement>('[data-cart-notice]');
  if(note){note.hidden=false;note.textContent='The cart is temporarily unavailable. Please reload to try again.';}
});
