import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Input, Select, Modal, Table } from '@/components/common';
import InventoryForm from '@/components/business/InventoryForm';
import '../styles/Inventory.css';

const USE_MOCK = true;

const MOCK_PRODUCTS = [
  { productid: 1, productname: 'Rosas Rojas' },
  { productid: 2, productname: 'Arreglo Premium' },
  { productid: 3, productname: 'Jarrón Cristal' },
];

const MOCK_LOCATIONS = [
  { locationid: 1, location_name: 'Sede Principal' },
  { locationid: 2, location_name: 'Sede Centro' },
];

const MOCK_PROVIDERS = [
  { providerid: 1, fullname: 'FloraPro' },
  { providerid: 2, fullname: 'Arte Floral' },
];

const MOCK_INVENTORY = [
  { inventoryid: 1, productid: 1, productname: 'Rosas Rojas', category: 'Flowers', locationid: 1, location_name: 'Sede Principal', providerid: 1, provider_name: 'FloraPro', quantity: 45, min_stock: 10, state: 'Active' },
  { inventoryid: 2, productid: 2, productname: 'Arreglo Premium', category: 'Arrangements', locationid: 2, location_name: 'Sede Centro', providerid: 2, provider_name: 'Arte Floral', quantity: 12, min_stock: 8, state: 'Active' },
];

const Inventory = () => {
  const [inventory, setInventory] = useState([]);
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [providers, setProviders] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    if (USE_MOCK) {
      setInventory(MOCK_INVENTORY);
      setProducts(MOCK_PRODUCTS);
      setLocations(MOCK_LOCATIONS);
      setProviders(MOCK_PROVIDERS);
    } else {
      // TODO: fetch real endpoints
    }
  }, []);

  const categories = ['All', 'Flowers', 'Arrangements', 'Accessories'];

  const filtered = useMemo(() => {
    return inventory.filter((i) => {
      const byName = i.productname.toLowerCase().includes(searchTerm.toLowerCase());
      const byCategory = selectedCategory === 'All' || i.category === selectedCategory;
      const byLocation = selectedLocation === 'All' || i.location_name === selectedLocation;
      return byName && byCategory && byLocation;
    });
  }, [inventory, searchTerm, selectedCategory, selectedLocation]);

  const columns = [
    { key: 'productname', title: 'Producto' },
    { key: 'category', title: 'Categoría' },
    { key: 'location_name', title: 'Sede' },
    { key: 'provider_name', title: 'Proveedor' },
    { key: 'quantity', title: 'Cantidad' },
    { key: 'min_stock', title: 'Stock mínimo' },
    { key: 'state', title: 'Estado', render: (v) => <span className={`status-badge status-badge--${String(v).toLowerCase()}`}>{v}</span> },
  ];

  const onCreate = (payload) => {
    setInventory((prev) => [
      ...prev,
      {
        inventoryid: prev.length ? Math.max(...prev.map((x) => x.inventoryid)) + 1 : 1,
        productid: payload.productid,
        productname: products.find(p => p.productid === payload.productid)?.productname || '',
        category: 'Flowers',
        locationid: payload.locationid,
        location_name: locations.find(l => l.locationid === payload.locationid)?.location_name || '',
        providerid: payload.providerid,
        provider_name: providers.find(pr => pr.providerid === payload.providerid)?.fullname || '',
        quantity: payload.quantity,
        min_stock: payload.min_stock,
        state: payload.state,
      },
    ]);
    setShowModal(false);
  };

  const onEdit = (row) => { setEditing(row); setShowModal(true); };

  const onSaveEdit = (payload) => {
    setInventory((prev) => prev.map((i) => i.inventoryid === editing.inventoryid ? {
      ...i,
      productid: payload.productid,
      productname: products.find(p => p.productid === payload.productid)?.productname || i.productname,
      locationid: payload.locationid,
      location_name: locations.find(l => l.locationid === payload.locationid)?.location_name || i.location_name,
      providerid: payload.providerid,
      provider_name: providers.find(pr => pr.providerid === payload.providerid)?.fullname || i.provider_name,
      quantity: payload.quantity,
      min_stock: payload.min_stock,
      state: payload.state,
    } : i));
    setEditing(null);
    setShowModal(false);
  };

  const handleDelete = (id) => setInventory((prev) => prev.filter((i) => i.inventoryid !== id));

  return (
    <div className="inventory-page">
      <div className="inventory-header">
        <h1>Inventario</h1>
        <Button variant="primary" icon="➕" onClick={() => { setEditing(null); setShowModal(true); }}>
          Agregar a inventario
        </Button>
      </div>

      <Card padding="medium" shadow="small" className="inventory-controls">
        <div className="controls-grid">
          <Input id="search" label="Buscar" placeholder="Buscar productos..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} leftIcon={<span>🔍</span>} />
          <Select id="category" label="Categoría" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} options={categories.map((c) => ({ label: c, value: c }))} />
          <Select id="location" label="Sede" value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)} options={[{ label: 'All', value: 'All' }, ...locations.map(l => ({ label: l.location_name, value: l.location_name }))]} />
        </div>
      </Card>

      <Card padding="medium" shadow="small">
        <Table
          columns={columns}
          data={filtered}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => onEdit(row)}>Editar</Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.inventoryid)}>Eliminar</Button>
            </>
          )}
        />
      </Card>

      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditing(null); }} title={editing ? 'Editar inventario' : 'Agregar a inventario'}>
        <InventoryForm
          initialValues={editing || undefined}
          onSubmit={editing ? onSaveEdit : onCreate}
          onCancel={() => { setShowModal(false); setEditing(null); }}
          mode={editing ? 'edit' : 'create'}
          products={products}
          locations={locations}
          providers={providers}
        />
      </Modal>
    </div>
  );
};

export default Inventory;
