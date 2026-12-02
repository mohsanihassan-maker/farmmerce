import { useState } from 'react';
import { Link } from 'react-router-dom';
import WorkspaceShell from '../components/workspace/WorkspaceShell';
import Overview from '../components/workspace/Overview';
import BuyerHome from '../components/BuyerHome';
import OrdersPanel from '../components/workspace/OrdersPanel';
import GroupPurchases from '../components/workspace/GroupPurchases';
import MealPlannerEmbed from '../components/MealPlannerEmbed';
import FoodBundleSelector from '../components/FoodBundleSelector';
import TraceabilityPanel from '../components/TraceabilityPanel';
import SupplierRequestsPanel, { type SupplierApplication } from '../components/workspace/SupplierRequestsPanel';
import PeoplePanel from '../components/workspace/PeoplePanel';
import type { DeliveryPlanData } from '../components/DeliveryPlan';
import type { TraceProduct } from '../types/traceability';
import MarketplaceView, { type MarketSegment } from '../components/MarketplaceView';
import { type WorkspaceOrder, type WorkspaceSummary } from '../components/workspace/data';

// Development-only visual review. This supplies component props, never an authenticated identity.
// No account is created, no API permissions are bypassed and all server mutations stay disabled.
const orders: WorkspaceOrder[] = [
  { id: 1042, status: 'CONFIRMED', totalAmount: 18500, createdAt: '2026-10-27T10:00:00Z', buyer: { name: 'Sample customer' }, shippingAddress: 'Sample fulfilment address', paymentMethod: 'cod', trackingNote: 'Sample update: your items are being prepared.', items: [{id:1,quantity:2,price:3500,product:{id:1,name:'Fresh tomatoes',unit:'basket'}},{id:2,quantity:1,price:11500,product:{id:2,name:'Harvest food bundle',unit:'bundle'}}] },
  { id: 1041, status: 'PENDING', totalAmount: 7200, createdAt: '2026-10-26T11:00:00Z', buyer:{name:'Example shopper'},items:[{id:3,quantity:2,price:3600,product:{id:3,name:'Fresh eggs',unit:'crate'}}]},
  { id: 1038, status: 'DELIVERED', totalAmount: 14000, createdAt: '2026-10-24T11:00:00Z', buyer:{name:'Example member'},items:[{id:4,quantity:2,price:7000,product:{id:4,name:'Seed starter pack',unit:'pack'}}]}
];
const summary: WorkspaceSummary = { orderCount:3,openOrders:2,deliveredOrders:1,recentOrders:orders,updatedAt:'2026-10-28T12:00:00Z',productCount:24,lowStock:3,missingSource:8,draftBatches:4,heldBatches:1,publishedBatches:12,userCount:48,farmerCount:6,applications:2,pendingSettlements:3,recordedOrderValue:39700 };
const emptyProducts: any[] = [];
const people = [{id:101,name:'Sample customer',email:'sample@example.invalid',role:'BUYER',createdAt:'2026-10-26T12:00:00Z'}, {id:102,name:'Sample supplier',email:'supplier@example.invalid',role:'FARMER',createdAt:'2026-10-24T12:00:00Z',profile:{farmName:'Sample farm',location:'Sample region'}}];
const groups = [
  {
    joinedAt: '2026-11-26T10:00:00Z',
    group: {
      id: 501,
      status: 'ACTIVE',
      expiresAt: new Date(Date.now() + 18 * 3600 * 1000).toISOString(),
      _count: { members: 3 },
      deal: {
        id: 301,
        title: '50kg Kebbi Stone-Free Lake Rice (10kg Neighbour Share)',
        description: 'Split a wholesale 50kg sack of parboiled stone-free Argungu rice among 5 households — 10kg bagged share per participant.',
        minParticipants: 5,
        discountPrice: '14500',
        originalPrice: '18500',
        imageUrl: '/harvest_standard_bundle_1775397565651.png',
        unit: '10kg share',
        farmerName: 'Argungu Rice Millers Co-op',
        active: true
      }
    }
  },
  {
    joinedAt: '2026-11-25T14:30:00Z',
    group: {
      id: 503,
      status: 'SUCCESS',
      expiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
      _count: { members: 5 },
      deal: {
        id: 303,
        title: '25L Ondo Red Palm Oil Jerrycan (5-Litre Household Share)',
        description: 'First-press unadulterated Ondo red palm oil decanted into sealed 5-litre food-grade kegs for 5 neighbours.',
        minParticipants: 5,
        discountPrice: '8500',
        originalPrice: '11000',
        imageUrl: '/harvest_pro_bundle_1775397604426.png',
        unit: '5L keg',
        farmerName: 'Ondo Oil Palm Estates',
        active: true
      }
    }
  }
];
const sampleTraceProducts: TraceProduct[] = [
  {
    id: 1,
    name: '10kg Local Stone-Free Ofada Rice',
    unit: '10kg bags',
    traceabilityId: 'FM-PROD-OFADA',
    farmer: { name: 'Abeokuta Heritage Rice Co-op' },
    traceBatches: [
      {
        id: 'FM-2026-OFADA01',
        code: 'FM-2026-OFADA01',
        originName: 'Owode Plot 4 & Mill House B',
        originArea: 'Obafemi Owode, Ogun State',
        harvestDate: '2026-11-12T00:00:00.000Z',
        bestBefore: '2027-08-12T00:00:00.000Z',
        quantity: 450,
        unit: '10kg bags',
        status: 'ACTIVE',
        publishedAt: '2026-11-16T09:30:00.000Z',
        createdAt: '2026-11-12T08:00:00.000Z',
        events: [
          {
            id: 'ev-1',
            stage: 'BATCH_REGISTERED',
            occurredAt: '2026-11-12T08:15:00.000Z',
            recordedAt: '2026-11-12T08:20:00.000Z',
            location: 'Obafemi Owode, Ogun State',
            note: 'Source details recorded. This is a declaration, not independent certification.',
            actorRole: 'FARMER'
          },
          {
            id: 'ev-2',
            stage: 'HARVESTED',
            occurredAt: '2026-11-12T14:00:00.000Z',
            recordedAt: '2026-11-12T15:10:00.000Z',
            location: 'Owode Lowland Paddy Plot 4',
            note: 'Paddy harvested at 19% moisture and sun-dried on raised tarpaulins to 13% moisture.',
            actorRole: 'FARMER'
          },
          {
            id: 'ev-3',
            stage: 'QUALITY_CHECKED',
            occurredAt: '2026-11-14T11:30:00.000Z',
            recordedAt: '2026-11-14T12:00:00.000Z',
            location: 'Abeokuta Co-op De-Stoning Mill',
            note: 'Optical & gravity de-stoner pass completed; zero stone tolerance verified across 5 random bag samples.',
            actorRole: 'FARMER'
          },
          {
            id: 'ev-4',
            stage: 'PACKED',
            occurredAt: '2026-11-15T16:00:00.000Z',
            recordedAt: '2026-11-15T16:25:00.000Z',
            location: 'Abeokuta Co-op Packaging Bay',
            note: 'Sealed in 10kg woven inner-lined sacks with tamper-evident batch QR tags.',
            actorRole: 'FARMER'
          },
          {
            id: 'ev-5',
            stage: 'PUBLISHED',
            occurredAt: '2026-11-16T09:30:00.000Z',
            recordedAt: '2026-11-16T09:30:00.000Z',
            location: 'Farmmerce Ogun Fulfilment Hub',
            note: 'Batch record made available to buyers.',
            actorRole: 'ADMIN'
          }
        ]
      },
      {
        id: 'FM-2026-OFADA02',
        code: 'FM-2026-OFADA02',
        originName: 'Owode South Plot 7 (Late November Run)',
        originArea: 'Obafemi Owode, Ogun State',
        harvestDate: '2026-11-26T00:00:00.000Z',
        bestBefore: '2027-08-26T00:00:00.000Z',
        quantity: 300,
        unit: '10kg bags',
        status: 'ACTIVE',
        publishedAt: null,
        createdAt: '2026-11-26T10:00:00.000Z',
        events: [
          {
            id: 'ev-6',
            stage: 'BATCH_REGISTERED',
            occurredAt: '2026-11-26T10:00:00.000Z',
            recordedAt: '2026-11-26T10:05:00.000Z',
            location: 'Obafemi Owode, Ogun State',
            note: 'Private draft registered for late-November parboiling run prior to final de-stoning inspection.',
            actorRole: 'FARMER'
          }
        ]
      }
    ]
  },
  {
    id: 2,
    name: 'Fresh Jos Plateau Roma Tomatoes',
    unit: '7kg baskets',
    traceabilityId: 'FM-PROD-ROMA',
    farmer: { name: 'Plateau Highland Growers' },
    traceBatches: [
      {
        id: 'FM-2026-ROMA02',
        code: 'FM-2026-ROMA02',
        originName: 'Barkin Ladi Irrigated Ridge 2',
        originArea: 'Barkin Ladi, Plateau State',
        harvestDate: '2026-11-24T00:00:00.000Z',
        bestBefore: '2026-12-08T00:00:00.000Z',
        quantity: 120,
        unit: '7kg baskets',
        status: 'ACTIVE',
        publishedAt: '2026-11-25T07:00:00.000Z',
        createdAt: '2026-11-24T06:30:00.000Z',
        events: [
          {
            id: 'ev-21',
            stage: 'BATCH_REGISTERED',
            occurredAt: '2026-11-24T06:30:00.000Z',
            recordedAt: '2026-11-24T06:45:00.000Z',
            location: 'Barkin Ladi, Plateau State',
            note: 'Early-morning harvest batch registered prior to crate sorting.',
            actorRole: 'FARMER'
          },
          {
            id: 'ev-22',
            stage: 'QUALITY_CHECKED',
            occurredAt: '2026-11-24T10:15:00.000Z',
            recordedAt: '2026-11-24T10:30:00.000Z',
            location: 'Jos Cold-Chain Aggregation Shed',
            note: 'Graded for firmness and uniform breaker-red ripeness; packed into ventilated stackable crates.',
            actorRole: 'FARMER'
          }
        ]
      }
    ]
  }
];

const sampleApplications: SupplierApplication[] = [
  {
    id: 201,
    name: 'Oluwaseun Adebayo',
    email: 'seun.adebayo@greenacres.ng',
    role: 'BUYER',
    createdAt: '2026-11-26T09:15:00Z',
    status: 'PENDING_FARMER',
    profile: {
      farmName: 'Green Acres Heritage Agro',
      location: 'Obafemi Owode, Abeokuta, Ogun State',
      farmSize: '18 Hectares · Irrigated Lowland & Screenhouse',
      crops: ['Local Ofada Rice', 'Sweet Honey Beans', 'Yellow Garri', 'Plantain Bunches'],
      bio: 'We operate an 18-hectare smallholder-integrated rice and staple farm in Obafemi Owode with in-house optical de-stoning and moisture-metered storage.',
      bankName: 'Access Bank Nigeria',
      accountNumber: '0148927361',
      applicationStatus: 'PENDING_FARMER'
    }
  },
  {
    id: 202,
    name: 'Amina Danjuma',
    email: 'amina@zariahighland.ng',
    role: 'BUYER',
    createdAt: '2026-11-25T15:40:00Z',
    status: 'PENDING_FARMER',
    profile: {
      farmName: 'Zaria Highland Tubers & Horticultural Co-op',
      location: 'Samaru, Zaria, Kaduna State',
      farmSize: '32 Hectares · 14 Partner Family Plots',
      crops: ['Jos & Zaria Roma Tomatoes', 'Dry Red Onions', 'White Yam Tubers', 'Bell Peppers'],
      bio: 'Cooperative of 14 dry-season irrigated vegetable and tuber growers in Zaria delivering crate-packed Roma tomatoes and cured red onions via overnight linehaul.',
      bankName: 'Guaranty Trust Bank (GTBank)',
      accountNumber: '0259184720',
      applicationStatus: 'PENDING_FARMER'
    }
  }
];

const sampleToday=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'});
const deliveryTomorrow=new Date(`${sampleToday}T00:00:00Z`);deliveryTomorrow.setUTCDate(deliveryTomorrow.getUTCDate()+1);
const sampleDeliveryPlan:DeliveryPlanData={id:1042,status:'CONFIRMED',preferredDate:sampleToday,deliveryPreference:'SPLIT',today:sampleToday,items:orders[0].items.map(item=>({id:item.id,quantity:item.quantity,product:{id:item.product.id,name:item.product.name,unit:item.product.unit||'units',availableFrom:null}})),deliveries:[{id:'design-preview-delivery',scheduledDate:deliveryTomorrow.toISOString().slice(0,10),timeWindow:'10am–2pm',customerNote:'Illustrative plan: the first part of this order is scheduled. The remaining items await a separate date.',status:'SCHEDULED',updatedAt:new Date().toISOString(),items:[{orderItemId:1,quantity:1}]}]};
export default function WorkspacePreview() {
  const [role, setRole] = useState('ADMIN');
  const [tab, setTab] = useState('admin-stats');
  const [marketSearch, setMarketSearch] = useState('');
  const [marketSegment, setMarketSegment] = useState<MarketSegment>('all');
  const user = {id:0,name:role === 'ADMIN' ? 'Farmmerce team' : role === 'FARMER' ? 'Sample supplier' : 'Sample shopper',role};
  return <><WorkspaceShell user={user} activeTab={tab} onTab={setTab} preview>
    {['admin-stats','dashboard'].includes(tab) ? <Overview user={user} onTab={setTab} sample={summary}/> : tab === 'buyer-home' ? <BuyerHome setActiveTab={setTab} onSearch={query => {setMarketSearch(query);setMarketSegment('all');setTab('marketplace');}} onBrowse={segment => {setMarketSearch('');setMarketSegment(segment);setTab('marketplace');}} sample={summary} sampleProducts={emptyProducts} previewUser={user}/> : ['admin-orders','my-orders','orders'].includes(tab) ? <OrdersPanel mode={tab === 'admin-orders' ? 'admin' : tab === 'orders' ? 'supplier' : 'buyer'} sample={orders} sampleDeliveryPlan={sampleDeliveryPlan}/> : tab === 'traceability' ? <TraceabilityPanel sample={sampleTraceProducts}/> : tab === 'admin-farmer-requests' ? <SupplierRequestsPanel sample={sampleApplications}/> : tab === 'meal-planner' ? <MealPlannerEmbed/> : tab === 'promos' ? <FoodBundleSelector/> : tab === 'marketplace' ? <MarketplaceView initialSearch={marketSearch} initialSegment={marketSegment}/> : tab === 'group-purchases' ? <GroupPurchases sample={groups}/> : tab === 'admin-users' ? <PeoplePanel currentUserId={0} sample={people}/> : <div className="ws-panel ws-empty"><h3>This screen uses your signed-in account.</h3><p>This design preview includes the overview, orders, people and group-buy screens. Your existing management tools remain available in the real dashboard.</p><Link to="/login" className="ws-primary">Open sign in</Link></div>}
  </WorkspaceShell><div className="ws-preview-controls" aria-label="Preview account type">{[['ADMIN','Admin'],['BUYER','Customer'],['FARMER','Supplier']].map(([value,label]) => <button key={value} aria-pressed={role===value} onClick={() => {setRole(value);setTab(value==='ADMIN'?'admin-stats':value==='FARMER'?'dashboard':'buyer-home');}}>{label}</button>)}</div></>;
}
