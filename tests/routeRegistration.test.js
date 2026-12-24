process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'unit-test-session-secret-32-characters-minimum';

const test = require('node:test');
const assert = require('node:assert/strict');

const controllerNames = [
    'akunSiswaController', 'authController', 'dashboardController', 'fucomController',
    'kriteriaController', 'laporanController', 'logController', 'nilaiController',
    'periodeController', 'portalSiswaController', 'profileController', 'rankingController',
    'riwayatController', 'siswaController', 'userManagementController', 'waspasController'
];

for (const name of controllerNames) {
    const path = require.resolve(`../controllers/${name}`);
    const handlers = new Proxy({}, { get: () => function routeHandlerStub(req, res, next) { if (next) next(); } });
    require.cache[path] = { id: path, filename: path, loaded: true, exports: handlers };
}

const lockPath = require.resolve('../middlewares/lockMiddleware');
require.cache[lockPath] = { id: lockPath, filename: lockPath, loaded: true, exports: (req, res, next) => next() };

const uploadPath = require.resolve('../middlewares/uploadMiddleware');
require.cache[uploadPath] = { id: uploadPath, filename: uploadPath, loaded: true, exports: { single: () => (req, res, next) => next() } };
const uploadFotoPath = require.resolve('../middlewares/uploadFotoMiddleware');
require.cache[uploadFotoPath] = { id: uploadFotoPath, filename: uploadFotoPath, loaded: true, exports: { single: () => (req, res, next) => next() } };
const siswaMiddlewarePath = require.resolve('../middlewares/siswaMiddleware');
require.cache[siswaMiddlewarePath] = {
    id: siswaMiddlewarePath,
    filename: siswaMiddlewarePath,
    loaded: true,
    exports: { isSiswa: (req, res, next) => next(), wajibGantiPasswordSiswa: (req, res, next) => next() }
};

const routeGroups = [
    ['adminRoutes', 19],
    ['akunSiswaRoutes', 4],
    ['authRoutes', 7],
    ['kepsekRoutes', 5],
    ['operatorRoutes', 27],
    ['profileRoutes', 5],
    ['sesiRoutes', 1],
    ['siswaRoutes', 9]
];

for (const [name, expectedCount] of routeGroups) {
    test(`${name} registers all ${expectedCount} expected endpoints`, () => {
        const routePath = require.resolve(`../routes/${name}`);
        delete require.cache[routePath];
        const router = require(routePath);
        const routes = router.stack.filter(layer => layer.route).map(layer => ({
            path: layer.route.path,
            methods: Object.keys(layer.route.methods).filter(method => layer.route.methods[method])
        }));

        assert.equal(routes.length, expectedCount);
        assert.ok(routes.every(route => route.methods.length > 0));
    });
}

test('route inventory includes 77 endpoints across all route groups', () => {
    assert.equal(routeGroups.reduce((sum, [, count]) => sum + count, 0), 77);
});
