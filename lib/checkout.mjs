import {createHash} from 'node:crypto';
import {z} from 'zod';
import {stripeClient,stripeMode} from './stripe.mjs';

const requestId = z.uuid();
const cartRequest = z.discriminatedUnion('action',[
  z.strictObject({
    action:z.literal('checkout'),requestId,
    lines:z.array(z.strictObject({
      id:z.string().regex(/^price_[a-zA-Z0-9]+$/).max(200),
      quantity:z.number().int().min(1).max(20),
    })).min(1).max(25),
  }),
  z.strictObject({
    action:z.literal('status'),requestId,
    sessionId:z.string().regex(/^cs_(?:test|live)_[a-zA-Z0-9_]+$/).max(250),
  }),
]);

const reply = (value, status=200) => Response.json(value,{
  status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},
});
const digest = value => createHash('sha256').update(value).digest('hex');

async function parseRequest(request) {
  const max = 8192;
  if (Number(request.headers.get('content-length'))>max || !request.body) return null;
  const reader=request.body.getReader(),chunks=[];
  let size=0;
  try {
    for (;;) {
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>max){await reader.cancel();return null;}
      chunks.push(value);
    }
    return cartRequest.parse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function createCheckoutHandler(manifest, {getKey,fetcher=fetch}) {
  const allowed = new Set(manifest.prices);
  const origin = new URL(manifest.url).origin;
  const store = digest(origin);
  return async request => {
    if (request.method!=='POST') return reply({error:'Use POST.'},405);
    if (request.headers.get('origin')!==new URL(request.url).origin) return reply({error:'Invalid checkout origin.'},403);
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||'')) return reply({error:'Use JSON.'},415);
    const input=await parseRequest(request);
    if (!input) return reply({error:'The cart request is invalid.'},400);

    let stripe;
    try {
      const key=getKey();
      if(stripeMode(key)!==manifest.live)throw Error('Stripe mode mismatch.');
      stripe=stripeClient(key,fetcher);
    } catch {
      return reply({error:'Checkout is temporarily unavailable.'},503);
    }

    if (input.action==='status') {
      try {
        const session=await stripe('checkout/sessions/'+input.sessionId);
        if(session.metadata?.folio_cart!==input.requestId || session.metadata?.folio_store!==store)
          return reply({error:'Checkout could not be verified.'},404);
        const confirmed=session.status==='complete' && ['paid','no_payment_required'].includes(session.payment_status);
        return reply({status:confirmed?'paid':session.status==='complete'?'pending':session.status==='expired'?'expired':'open'});
      } catch {
        return reply({error:'Checkout could not be verified.'},502);
      }
    }
    const ids = input.lines.map(line=>line.id);
    if (new Set(ids).size!==ids.length) return reply({error:'The cart contains duplicate items.'},400);
    if (ids.some(id=>!allowed.has(id))) return reply({error:'An item in the cart has changed. Remove it and add it again.'},409);

    const shop=origin+'/shop/';
    const body=new URLSearchParams({
      mode:'payment',
      success_url:shop+'?checkout=success&session_id={CHECKOUT_SESSION_ID}',
      cancel_url:shop+'?checkout=cancel',
      'metadata[folio_cart]':input.requestId,
      'metadata[folio_store]':store,
    });
    input.lines.forEach(({id,quantity},index)=>{
      body.set(`line_items[${index}][price]`,id);
      body.set(`line_items[${index}][quantity]`,String(quantity));
    });
    if(manifest.automaticTax)body.set('automatic_tax[enabled]','true');
    if(manifest.allowPromotionCodes)body.set('allow_promotion_codes','true');
    manifest.shippingCountries.forEach((country,index)=>{
      body.set(`shipping_address_collection[allowed_countries][${index}]`,country);
    });
    manifest.shippingRates.forEach((rate,index)=>body.set(`shipping_options[${index}][shipping_rate]`,rate));
    try {
      const session=await stripe('checkout/sessions',{
        body,idempotencyKey:'folio-'+digest(store+':'+input.requestId),
      });
      if(typeof session.expires_at==='number'&&session.expires_at<=Date.now()/1000)
        return reply({error:'This checkout expired. Select checkout again to start a new session.',retryWithNewId:true},409);
      if(typeof session.url!=='string'||new URL(session.url).protocol!=='https:')throw Error('Missing hosted checkout URL.');
      return reply({url:session.url});
    } catch (error) {
      if(error.status===400||error.status===404)
        return reply({error:'Stripe could not accept this cart. Check item availability and try again.'},409);
      return reply({error:'Could not open checkout. Your cart has been kept.'},502);
    }
  };
}
