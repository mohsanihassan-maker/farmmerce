import Checkout, { type CheckoutPreviewData } from './Checkout';
const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Lagos',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const value=(type:string)=>parts.find(part=>part.type===type)!.value;
const today=`${value('year')}-${value('month')}-${value('day')}`;
const plus=(days:number)=>{const date=new Date(`${today}T00:00:00Z`);date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10);};
const sample:CheckoutPreviewData={items:[{productId:101,quantity:2,product:{name:'Sample fresh tomatoes',price:3500}},{productId:102,quantity:1,product:{name:'Sample rice bag',price:12000}}],subtotal:19000,availability:{today,timeZone:'Africa/Lagos',products:[{id:101,name:'Sample fresh tomatoes',stock:10,availableFrom:plus(1)},{id:102,name:'Sample rice bag',stock:10,availableFrom:plus(4)}]},deliveryZones:{freeDeliveryThreshold:50000,zones:[{id:1,name:'Lagos Mainland',state:'Lagos',fee:2000},{id:2,name:'Lagos Island',state:'Lagos',fee:3000},{id:3,name:'Ogun (Mowe / Ibafo / Abeokuta)',state:'Ogun',fee:3500},{id:4,name:'Abuja (FCT)',state:'FCT',fee:4500}]}};
export default function CheckoutPreview(){return <Checkout previewData={sample}/>;}
