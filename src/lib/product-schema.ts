import { shopBase, type ShopIdentity } from './shop-identity';
export function productSchema(shop:ShopIdentity,product:{id:string;slug:string;name:string;description:string|null;price_cents:number;image_url:string|null;category:string|null;is_digital:boolean},suffix=`/p/${product.slug}`) {
  const base=shopBase(shop); const url=base+suffix;
  return {'@context':'https://schema.org','@type':'Product','@id':`${url}#product`,name:product.name,description:product.description??product.name,sku:product.id,url,...(product.category?{category:product.category}:{}),...(product.image_url?{image:new URL(product.image_url,base).href}:{}),offers:{'@type':'Offer',url,priceCurrency:'EUR',price:(product.price_cents/100).toFixed(2),...(product.is_digital?{availability:'https://schema.org/InStock'}:{}),seller:{'@type':'Organization',name:shop.name,'@id':`${base}#organization`}}};
}
