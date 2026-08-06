const { PrismaClient } = require('@prisma/client');
const QRCode = require('qrcode'); // Logic assumes 'npm install qrcode'
const prisma = new PrismaClient();

// Generate a new batch for a product and return QR data URL
const generateBatchQR = async (req, res) => {
  try {
    const { productId, origin, harvestDate } = req.body;

    // Create Batch Record
    const batch = await prisma.productBatch.create({
      data: {
        productId: parseInt(productId),
        origin,
        harvestDate: new Date(harvestDate),
        batchCode: `BATCH-${Date.now()}-${Math.floor(Math.random() * 1000)}`

      }
    });

    // Initial "Harvested" Event
    await prisma.traceabilityEvent.create({
      data: {
        batchId: batch.id,
        status: 'HARVESTED',
        location: origin,
        description: 'Freshly harvested from the farm.'
      }
    });

    // Generate QR Data Link (pointing to our frontend PWA)
    // E.g. https://fammerce.app/trace/BATCH-123
    const traceUrl = `http://localhost:5173/trace/${batch.batchCode}`;

    const qrImage = await QRCode.toDataURL(traceUrl);

    res.status(201).json({
      batch,
      qrImage,
      traceUrl
    });
  } catch (error) {
    console.error("QR Generation Error:", error);
    res.status(500).json({ message: 'Failed to generate QR code' });
  }
};

const getBatchJourney = async (req, res) => {
  try {
    const { code } = req.params;

    const batch = await prisma.productBatch.findUnique({
      where: { batchCode: code },
      include: {
        product: {
          include: {
            farmer: { select: { name: true, businessName: true, email: true } }
          }
        },
        events: {
          orderBy: { timestamp: 'asc' }
        }
      }
    });

    if (!batch) return res.status(404).json({ message: 'Batch not found' });

    res.json(batch);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching traceability data' });
  }
};

const addEvent = async (req, res) => {
  try {
    const { batchId } = req.params;
    const { status, location, description } = req.body;

    const event = await prisma.traceabilityEvent.create({
      data: {
        batchId: parseInt(batchId),
        status,
        location,
        description
      }
    });
    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ message: 'Error adding event' });
  }
}

module.exports = { generateBatchQR, getBatchJourney, addEvent };
