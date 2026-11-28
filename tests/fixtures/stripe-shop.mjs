export const fixtureStripeKey = mode => ['sk',mode,'folioFixture'].join('_');

export function fixtureStripe({live=false}={}) {
  const products=[
    {id:'prod_Atlantic',name:'Atlantic morning – A4',description:'An archival print of a morning on the Atlantic coast.',
      default_price:'price_AtlanticSmall',active:true,livemode:live,images:['/folio-assets/starter/coast.webp'],
      metadata:{folio_group:'atlantic-morning',folio_group_title:'Atlantic morning',folio_collections:'Coastal prints, All prints'}},
    {id:'prod_AtlanticLarge',name:'Atlantic morning – A3',description:'An archival print of the Atlantic coast.',
      default_price:'price_AtlanticLarge',active:true,livemode:live,images:['/folio-assets/starter/coast.webp'],
      metadata:{folio_group:'atlantic-morning',folio_group_title:'Atlantic morning',folio_collections:'Coastal prints, All prints'}},
    {id:'prod_Lisbon',name:'The way home',description:'A photograph of terracotta rooftops in Lisbon.',
      default_price:'price_Lisbon',active:true,livemode:live,images:['/folio-assets/starter/city.webp'],
      metadata:{folio_collections:'All prints'}},
    {id:'prod_Private',name:'Private product',default_price:'price_Private',active:true,livemode:live,metadata:{folio_hidden:'true'}},
  ];
  function price(id,product,unit_amount,nickname,metadata={}) {
    return {id,product,unit_amount,nickname,metadata,active:true,livemode:live,currency:'eur',
      type:'one_time',billing_scheme:'per_unit',created:1};
  }
  const prices=[
    price('price_AtlanticSmall','prod_Atlantic',2800,'A4',{folio_size:'A4',folio_sku:'ATL-A4'}),
    price('price_AtlanticLarge','prod_AtlanticLarge',3500,'A3',{folio_size:'A3',folio_sku:'ATL-A3'}),
    price('price_Lisbon','prod_Lisbon',2800,'Standard'),
    price('price_Private','prod_Private',9900,'Hidden'),
    {...price('price_Subscription','prod_Atlantic',2000,'Subscription'),type:'recurring'},
    {...price('price_OtherCurrency','prod_Atlantic',3000,'USD'),currency:'usd'},
  ];
  const sessions=new Map();
  const requests=[];
  const remote=async(url,options={})=>{
    requests.push({url,options});
    if(url.pathname==='/v1/products'||url.pathname==='/v1/prices'){
      const rows=url.pathname.endsWith('/products')?products:prices;
      return Response.json(url.searchParams.has('starting_after')?
        {data:rows.slice(1),has_more:false}:{data:rows.slice(0,1),has_more:rows.length>1});
    }
    if(url.pathname==='/v1/checkout/sessions'&&options.method==='POST'){
      const params=options.body;
      const id='cs_'+(live?'live':'test')+'_folioFixture'+(sessions.size+1);
      const session={
        id,url:'https://checkout.stripe.com/c/pay/'+id,status:'open',payment_status:'unpaid',
        metadata:{folio_cart:params.get('metadata[folio_cart]'),folio_store:params.get('metadata[folio_store]')},
      };
      sessions.set(id,session);
      return Response.json(session);
    }
    const id=url.pathname.split('/').at(-1);
    if(sessions.has(id))return Response.json(sessions.get(id));
    return Response.json({}, {status:404});
  };
  return {products,prices,requests,sessions,remote};
}
