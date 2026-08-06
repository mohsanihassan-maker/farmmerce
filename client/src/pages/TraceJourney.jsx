import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, Calendar, Truck, CheckCircle, Package } from 'lucide-react';

const TraceJourney = () => {
    const { code } = useParams();
    const [journeyData, setJourneyData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchJourney = async () => {
            try {
                const res = await fetch(`http://localhost:5000/api/trace/${code}`);
                if (res.ok) {
                    setJourneyData(await res.json());
                } else {
                    // Mock Data for Demo if backend not connected or not found
                    if (code === 'DEMO-123') {
                        setJourneyData({
                            batchCode: 'DEMO-123',
                            harvestDate: new Date(),
                            origin: 'Green Valley Farm, CA',
                            product: {
                                name: 'Organic Kale',
                                farmer: { businessName: 'Green Valley Farms' }
                            },
                            events: [
                                { id: 1, status: 'HARVESTED', location: 'Green Valley Farm, CA', timestamp: new Date(Date.now() - 86400000 * 2), description: 'Harvested at peak freshness.' },
                                { id: 2, status: 'IN_TRANSIT', location: 'Logistics Hub A', timestamp: new Date(Date.now() - 86400000), description: 'Sorted and packed for distributed.' },
                                { id: 3, status: 'DELIVERED', location: 'Whole Foods Market', timestamp: new Date(), description: 'Arrived at retail location.' },
                            ]
                        });
                    }
                }
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchJourney();
    }, [code]);

    if (loading) return <div className="min-h-screen flex items-center justify-center text-primary">Loading Traceability Data...</div>;

    if (!journeyData) return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-neutral-50">
            <Package size={48} className="text-neutral-300 mb-4" />
            <h2 className="text-xl font-bold text-neutral-800">Batch Not Found</h2>
            <p className="text-neutral-500">The QR code you scanned is invalid or the batch does not exist.</p>
        </div>
    );

    return (
        <div className="min-h-screen bg-neutral-50 py-12 px-4">
            <div className="max-w-lg mx-auto bg-white rounded-3xl shadow-xl overflow-hidden border border-neutral-100">
                <div className="bg-primary p-8 text-white text-center">
                    <h1 className="text-2xl font-bold mb-2">Farm to Table Journey</h1>
                    <p className="opacity-80 text-sm">Batch: {journeyData.batchCode}</p>
                </div>

                <div className="p-8">
                    <div className="flex items-center gap-4 mb-8 p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
                        <div className="w-16 h-16 bg-neutral-200 rounded-xl flex items-center justify-center text-2xl">🥬</div>
                        <div>
                            <h2 className="font-bold text-lg text-neutral-800">{journeyData.product?.name}</h2>
                            <p className="text-neutral-600 text-sm">{journeyData.product?.farmer?.businessName}</p>
                        </div>
                    </div>

                    <div className="space-y-8 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-200">
                        {journeyData.events?.map((event, index) => (
                            <div key={event.id} className="relative flex gap-6 animate-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: `${index * 150}ms` }}>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 border-4 border-white ${event.status === 'DELIVERED' ? 'bg-secondary text-primary' : 'bg-primary text-white'
                                    }`}>
                                    {event.status === 'HARVESTED' && <Leaf size={14} />}
                                    {event.status === 'IN_TRANSIT' && <Truck size={14} />}
                                    {event.status === 'DELIVERED' && <CheckCircle size={14} />}
                                    {!['HARVESTED', 'IN_TRANSIT', 'DELIVERED'].includes(event.status) && <MapPin size={14} />}
                                </div>
                                <div>
                                    <span className="text-xs font-bold tracking-wider text-primary uppercase">{event.status.replace('_', ' ')}</span>
                                    <h3 className="font-bold text-neutral-800">{event.location}</h3>
                                    <p className="text-sm text-neutral-500 mt-1">{event.description}</p>
                                    <p className="text-xs text-neutral-400 mt-2 flex items-center gap-1">
                                        <Calendar size={12} />
                                        {new Date(event.timestamp).toLocaleString()}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-neutral-50 p-6 text-center border-t border-neutral-100">
                    <img src="/Logo.png" alt="Fammerce" className="h-6 mx-auto opacity-50 grayscale" />
                </div>
            </div>
        </div>
    );
};
// Helper icon component
const Leaf = ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 6.17-2.8 11a7 7 0 0 1-5.2 7Z" /><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" /></svg>;

export default TraceJourney;
