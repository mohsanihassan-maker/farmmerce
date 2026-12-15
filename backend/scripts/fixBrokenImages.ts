import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const BROKEN_IMAGE_URLS = new Set([
    'https://images.unsplash.com/photo-1550258114-b8a917d63057?w=800&q=80',
    'https://images.unsplash.com/photo-1566385101042-1a000c1268c4?w=800&q=80',
    'https://images.unsplash.com/photo-1592394933324-998bd5eccfbb?w=800&q=80',
    'https://images.unsplash.com/photo-1536511118311-66487e411ea2?w=800&q=80',
    'https://images.unsplash.com/photo-1595855709915-0b043928a491?w=800&q=80',
    'https://images.unsplash.com/photo-1619566636858-adf3ef46400c?w=800&q=80',
    'https://images.unsplash.com/photo-1590779033100-9f60502a3a3d?w=800&q=80',
    'https://images.unsplash.com/photo-1488459711615-ef58135bc9ef?w=800&q=80',
    'https://images.unsplash.com/photo-1604503468506-a8da13d827d0?w=800&q=80',
    'https://images.unsplash.com/photo-1546470427-e26264be0b11?w=400&h=300&fit=crop',
    'https://images.unsplash.com/photo-1596450514735-2410a52ea09e?w=400&h=300&fit=crop',
    'https://images.unsplash.com/photo-1512058560366-5bb3967385ad?w=400&h=300&fit=crop',
    'https://images.unsplash.com/photo-1593106578502-27f50a41dcf2?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60',
    'https://images.unsplash.com/photo-1604329760661-e71dc83f8f1a?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60',
]);

const VERIFIED_IMAGES = {
    tomato: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=800&q=80',
    carrot: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=800&q=80',
    onion: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=800&q=80',
    leafyVeg: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=800&q=80',
    otherVeg: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&q=80',
    banana: 'https://images.unsplash.com/photo-1528825871115-3581a5387919?w=800&q=80',
    citrus: 'https://images.unsplash.com/photo-1557800636-894a64c1696f?w=800&q=80',
    tropicalFruit: 'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=800&q=80',
    otherFruit: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=800&q=80',
    rice: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=80',
    otherGrain: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&q=80',
    potato: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=800&q=80',
    yam: 'https://images.unsplash.com/photo-1596003906949-67221c37965c?w=800&q=80',
    poultry: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=800&q=80',
    otherLivestock: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=800&q=80',
    bundle: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80',
    soup: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80',
};

function pickProductImage(name: string, category?: string | null): string {
    const n = name.toLowerCase();
    const c = (category || '').toLowerCase();

    if (c === 'vegetables' || n.includes('tomato') || n.includes('spinach') || n.includes('carrot')) {
        if (n.includes('tomato')) return VERIFIED_IMAGES.tomato;
        if (n.includes('carrot')) return VERIFIED_IMAGES.carrot;
        if (n.includes('onion')) return VERIFIED_IMAGES.onion;
        if (
            n.includes('spinach') ||
            n.includes('shoko') ||
            n.includes('tete') ||
            n.includes('ewedu') ||
            n.includes('bitter') ||
            n.includes('ugu') ||
            n.includes('pumpkin') ||
            n.includes('lettuce')
        ) {
            return VERIFIED_IMAGES.leafyVeg;
        }
        return VERIFIED_IMAGES.otherVeg;
    }

    if (c === 'fruits') {
        if (n.includes('banana')) return VERIFIED_IMAGES.banana;
        if (n.includes('orange') || n.includes('tangerine') || n.includes('lime')) return VERIFIED_IMAGES.citrus;
        if (n.includes('pawpaw') || n.includes('mango') || n.includes('guava') || n.includes('soursop')) {
            return VERIFIED_IMAGES.tropicalFruit;
        }
        return VERIFIED_IMAGES.otherFruit;
    }

    if (c === 'grains') {
        if (n.includes('rice')) return VERIFIED_IMAGES.rice;
        return VERIFIED_IMAGES.otherGrain;
    }

    if (c === 'tubers') {
        if (n.includes('potato')) return VERIFIED_IMAGES.potato;
        return VERIFIED_IMAGES.yam;
    }

    if (c === 'livestock') {
        if (n.includes('chicken') || n.includes('turkey') || n.includes('egg') || n.includes('chick')) {
            return VERIFIED_IMAGES.poultry;
        }
        return VERIFIED_IMAGES.otherLivestock;
    }

    if (c === 'bundles') {
        if (n.includes('fruit')) return VERIFIED_IMAGES.otherFruit;
        return VERIFIED_IMAGES.bundle;
    }

    return VERIFIED_IMAGES.bundle;
}

async function isHttpImageOk(url: string, cache: Map<string, boolean>): Promise<boolean> {
    if (cache.has(url)) return cache.get(url)!;
    if (BROKEN_IMAGE_URLS.has(url)) {
        cache.set(url, false);
        return false;
    }
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        // Local asset paths like /harvest_*_bundle_*.png
        cache.set(url, true);
        return true;
    }
    try {
        let res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(8000) });
        if (res.status === 405 || res.status === 403) {
            res = await fetch(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(8000) });
        }
        const ok = res.ok;
        cache.set(url, ok);
        return ok;
    } catch {
        cache.set(url, false);
        return false;
    }
}

async function main() {
    const prisma = new PrismaClient();
    const cache = new Map<string, boolean>();

    try {
        const products = await prisma.product.findMany({
            select: { id: true, name: true, imageUrl: true, category: { select: { name: true } } },
            orderBy: { id: 'asc' },
        });

        let updatedProducts = 0;
        for (const product of products) {
            const currentUrl = (product.imageUrl || '').trim();
            const ok = currentUrl ? await isHttpImageOk(currentUrl, cache) : false;
            if (!ok) {
                const replacement = pickProductImage(product.name, product.category?.name);
                await prisma.product.update({
                    where: { id: product.id },
                    data: { imageUrl: replacement },
                });
                updatedProducts++;
            }
        }

        const recipes = await prisma.recipe.findMany({
            select: { id: true, title: true, imageUrl: true },
            orderBy: { id: 'asc' },
        });

        let updatedRecipes = 0;
        for (const recipe of recipes) {
            const currentUrl = (recipe.imageUrl || '').trim();
            const ok = currentUrl ? await isHttpImageOk(currentUrl, cache) : false;
            if (!ok) {
                const replacement =
                    recipe.title.toLowerCase().includes('yam') ? VERIFIED_IMAGES.potato : VERIFIED_IMAGES.soup;
                await prisma.recipe.update({
                    where: { id: recipe.id },
                    data: { imageUrl: replacement },
                });
                updatedRecipes++;
            }
        }

        // Post-update verification scan across all products & recipes
        const verifyCache = new Map<string, boolean>();
        const verifyProducts = await prisma.product.findMany({ select: { id: true, name: true, imageUrl: true } });
        const brokenProductsAfter: Array<{ id: number; name: string; imageUrl: string | null }> = [];
        for (const product of verifyProducts) {
            const url = (product.imageUrl || '').trim();
            if (!url || !(await isHttpImageOk(url, verifyCache))) {
                brokenProductsAfter.push(product);
            }
        }

        const verifyRecipes = await prisma.recipe.findMany({ select: { id: true, title: true, imageUrl: true } });
        const brokenRecipesAfter: Array<{ id: number; title: string; imageUrl: string | null }> = [];
        for (const recipe of verifyRecipes) {
            const url = (recipe.imageUrl || '').trim();
            if (!url || !(await isHttpImageOk(url, verifyCache))) {
                brokenRecipesAfter.push(recipe);
            }
        }

        console.log(
            JSON.stringify(
                {
                    updatedProducts,
                    updatedRecipes,
                    totalProductsChecked: verifyProducts.length,
                    brokenProductsRemaining: brokenProductsAfter.length,
                    totalRecipesChecked: verifyRecipes.length,
                    brokenRecipesRemaining: brokenRecipesAfter.length,
                },
                null,
                2
            )
        );

        if (brokenProductsAfter.length > 0 || brokenRecipesAfter.length > 0) {
            console.error('Remaining broken URLs:', { brokenProductsAfter, brokenRecipesAfter });
            process.exitCode = 1;
        }
    } finally {
        await prisma.$disconnect();
    }
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
