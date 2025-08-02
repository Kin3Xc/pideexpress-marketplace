export default function AdminPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          🛠️ Panel de Administración
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Gestiona tu marketplace local desde aquí
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold mb-2">📊 Dashboard</h3>
            <p className="text-gray-600">Vista general de métricas</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold mb-2">📦 Productos</h3>
            <p className="text-gray-600">Gestiona el catálogo</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold mb-2">🛒 Pedidos</h3>
            <p className="text-gray-600">Administra pedidos</p>
          </div>
        </div>

        <div className="mt-12">
          <p className="text-gray-500">
            API Status: <span className="text-green-600">✅ Conectado</span>
          </p>
        </div>
      </div>
    </div>
  );
}
