import {Alert, Button, ChakraProvider, CloseButton, Flex, IconButton, NumberInput, createSystem, defaultConfig} from '@chakra-ui/react';
import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';

const {globalCss: _globalCss, ...baseConfig} = defaultConfig;
const shopSystem = createSystem(baseConfig, {
  cssVarsRoot: ':where(.paper)',
  preflight: false,
  globalCss: {
    ':where([data-shop-control], [data-cart-controls])': {colorPalette:'gray'},
  },
});

export type CartRow = {id:string; title:string; option:string; quantity:number};

const solid = {
  bg:'var(--shop-button-bg)', color:'var(--shop-button-text)',
  _hover:{opacity:0.88},
} as const;
const outline = {
  variant:'outline', bg:'transparent', color:'inherit', borderColor:'var(--line)',
  _hover:{borderColor:'currentColor', bg:'transparent'},
} as const;

function Plus() {
  return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3.5 8h9m-4.5-4.5v9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>;
}

function Arrow() {
  return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 12 12 4M6 4h6v6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>;
}

function AddButton({primary=false}:{primary?:boolean}) {
  return <Button type="submit" size={primary?'lg':'sm'} borderStyle="solid" {...(primary?solid:outline)}>
    Add to cart <Plus/>
  </Button>;
}

function QuantityStepper({limit,quantity=1,label='Quantity',product=false,onUpdate}:{
  limit:number;
  quantity?:number;
  label?:string;
  product?:boolean;
  onUpdate?:(quantity:number)=>void;
}) {
  const [value,setValue]=useState(String(quantity));
  useEffect(()=>setValue(String(quantity)),[quantity]);
  const size=product?'lg':'sm';
  const stepButton={
    size, variant:'ghost', color:'inherit', flex:'none', rounded:'none',
    _hover:{bg:'var(--line)'},
  } as const;
  return <NumberInput.Root size={size} width="fit-content" min={1} max={limit} smallStep={1}
    inputMode="numeric" pattern="[0-9]+" name={product?'quantity':undefined} required={product}
    value={value} allowOverflow={false} onValueChange={({value,valueAsNumber})=>{
      if(value===''){setValue('');return;}
      if(!Number.isInteger(valueAsNumber))return;
      const next=Math.min(limit,Math.max(1,valueAsNumber));
      setValue(String(next));
      if(next!==quantity)onUpdate?.(next);
    }} onValueCommit={({value})=>{if(value==='')setValue(String(quantity))}}>
    {product&&<NumberInput.Label color="inherit" display="block" fontSize="sm" fontWeight="medium" mb="1">
      {label}
    </NumberInput.Label>}
    <Flex align="center" borderWidth="1px" borderStyle="solid" borderColor="var(--line)" rounded="l2">
      <NumberInput.DecrementTrigger asChild>
        <IconButton {...stepButton} aria-label={'Decrease '+label.toLowerCase()}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </IconButton>
      </NumberInput.DecrementTrigger>
      <NumberInput.Input aria-label={label} width={product?'12':'10'} px="0" textAlign="center"
        border="0" rounded="none" color="inherit" fontVariantNumeric="tabular-nums"
        focusVisibleRing="inside"/>
      <NumberInput.IncrementTrigger asChild>
        <IconButton {...stepButton} aria-label={'Increase '+label.toLowerCase()}><Plus/></IconButton>
      </NumberInput.IncrementTrigger>
    </Flex>
  </NumberInput.Root>;
}

export function ShopControls({mounts,rows,count,error,checkingOut,limit,onOpen,onUpdate,onRemove,onCheckout}:{
  mounts:HTMLElement[];
  rows:CartRow[];
  count:number;
  error:string;
  checkingOut:boolean;
  limit:number;
  onOpen:()=>void;
  onUpdate:(id:string,quantity:number)=>void;
  onRemove:(id:string)=>void;
  onCheckout:()=>void;
}) {
  return <ChakraProvider value={shopSystem}>
    {mounts.map((mount,index)=>{
      const kind=mount.dataset.shopControl;
      return createPortal(kind==='cart'
        ? <Button type="button" size="md" variant="ghost" h="11" minW="11" px="2" gap="1.5"
          border="0" rounded="var(--radius, 0px)" color="inherit" _hover={{bg:'var(--tile)'}}
          aria-label={`Cart, ${count} ${count===1?'item':'items'}`} aria-haspopup="dialog" data-cart-open onClick={onOpen}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1.75 3.25h2l2.05 9.5h9.5l2.2-7H4.25"/>
            <circle cx="7" cy="16.25" r="1"/><circle cx="14.75" cy="16.25" r="1"/>
          </svg>
          <span className="ds-cart-count" data-cart-count aria-hidden="true">{count}</span>
        </Button>
        : kind==='product'
          ? <><QuantityStepper limit={limit} product/><AddButton primary/></>
          : <AddButton/>,mount,index);
    })}
    <form method="dialog" className="ds-cart-head">
      <h2 id="folio-cart-title">Your cart</h2>
      <CloseButton type="submit" size="sm" variant="ghost" color="inherit" aria-label="Close cart"
        _hover={{bg:'var(--line)'}}/>
    </form>
    {rows.length>0
      ? <ul data-cart-items className="ds-cart-items">{rows.map(row=>
        <li key={row.id}>
          <div><strong>{row.title}</strong>{row.option&&<small>{row.option}</small>}</div>
          <QuantityStepper limit={limit} quantity={row.quantity}
            label={'Quantity for '+row.title+(row.option?', '+row.option:'')}
            onUpdate={quantity=>onUpdate(row.id,quantity)}/>
          <CloseButton size="sm" variant="ghost" color="inherit" aria-label={'Remove '+row.title+(row.option?', '+row.option:'')}
            _hover={{bg:'var(--line)'}} onClick={()=>onRemove(row.id)}/>
        </li>
      )}</ul>
      : <p data-cart-empty>Your cart is empty.</p>}
    {error&&<Alert.Root status="error" variant="subtle" size="sm" data-cart-error>
      <Alert.Indicator/><Alert.Description>{error}</Alert.Description>
    </Alert.Root>}
    {rows.length>0&&<div data-cart-actions>
      <p>Stripe shows the final total and any delivery charges at checkout.</p>
      <Button type="button" size="lg" width="full" borderStyle="solid" {...solid} data-cart-checkout
        loading={checkingOut} loadingText="Opening Stripe…" onClick={onCheckout}>
        Continue to checkout <Arrow/>
      </Button>
    </div>}
  </ChakraProvider>;
}
