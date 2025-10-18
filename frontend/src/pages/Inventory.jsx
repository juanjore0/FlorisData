import { useMemo, useState, useEffect } from 'react';
import { Button, Form, FormGroup, FormRow, Input, Select, Card, Table } from '@/components/common';
import '../styles/Inventory.css';

const USE_MOCK = true; // ← Cambia a false cuando conectes al backend

// Datos mock con el mismo shape esperado por la tabla/filtrado
const MOCK_INVENTORY = [
  { inventoryid: 1, name: 'Rosas Rojas', category: 'Flores', stock: 45, min_stock: 10, provider_name: 'FloraPro', location_name: 'Sede Principal', state: 'Active' },
  { inventoryid: 2, name: 'Arreglo Premium', category: 'Arreglos', stock: 12, min_stock: 8, provider_name: 'Arte Floral', location_name: 'Sede Centro', state: 'Active' },
  { inventoryid: 3, name: 'Jarrón Cristal', category: 'Accesorios', stock: 8, min_stock: 5, provider_name: 'DecorGlass', location_name: 'Sede Principal', state: 'Inactive' },
  { inventoryid: 4, name: 'Girasoles', category: 'Flores', stock: 35, min_stock: 10, provider_name: 'FloraPro', location_name: 'Sede Norte', state: 'Active' },
  { inventoryid: 5, name: 'Rosas Rojas', category: 'Flores', stock: 45, min_stock: 10, provider_name: 'FloraPro', location_name: 'Sede Norte', state: 'Active' },
  { inventoryid: 5, name: 'Rosas Rojas', category: 'Flores', stock: 45, min_stock: 10, provider_name: 'FloraPro', location_name: 'Sede Principal', state: 'Active' },
];

const MOCK_LOCATIONS = [
  { locationid: 1, location_name: 'Sede Principal' },
  { locationid: 2, location_name: 'Sede Centro' },
  { locationid: 3, location_name: 'Sede Norte' },
];

const Inventory = () => {
  const [inventory, setInventory] = useState([]);
  const [locations, setLocations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [selectedLocation, setSelectedLocation] = useState('Todas');
  const [selectedRows, setSelectedRows] = useState([]);

  const categories = ['Todas', 'Flores', 'Arreglos', 'Accesorios'];

  // Carga de datos (mock o API)
  useEffect(() => {
    if (USE_MOCK) {
      setInventory(MOCK_INVENTORY);
    } else {
      fetch('http://localhost:4000/inventory')
        .then((res) => res.json())
        .then((data) => setInventory(data))
        .catch((err) => console.error(err));
    }
  }, []);

  useEffect(() => {
    if (USE_MOCK) {
      setLocations(MOCK_LOCATIONS);
    } else {
      fetch('http://localhost:4000/inventory/locations')
        .then((res) => res.json())
        .then((data) => setLocations(data))
        .catch((err) => console.error(err));
    }
  }, []);

  // Filtrado
  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'Todas' || item.category === selectedCategory;
      const matchesLocation = selectedLocation === 'Todas' || item.location_name === selectedLocation;
      return matchesSearch && matchesCategory && matchesLocation;
    });
  }, [inventory, searchTerm, selectedCategory, selectedLocation]);

  // Columnas de la tabla
  const columns = [
    { key: 'name', title: 'Producto' },
    { key: 'category', title: 'Categoría' },
    { key: 'stock', title: 'Stock' },
    { key: 'min_stock', title: 'Stock Mínimo' },
    { key: 'provider_name', title: 'Proveedor' },
    { key: 'location_name', title: 'Sede' },
    {
      key: 'state',
      title: 'Estado',
      render: (v) => <span className={`status-badge status-badge--${String(v).toLowerCase()}`}>{v}</span>,
    },
  ];

  // Acciones (por ahora, solo frontend)
  const handleDelete = (inventoryid) => {
    setInventory((prev) => prev.filter((i) => i.inventoryid !== inventoryid));
  };

  return (
    <div className="inventory-page">
      <div className="inventory-header">
        <h1>Inventario</h1>
        <Button variant="primary" icon="➕" onClick={() => alert('Abrir modal de crear (frontend)')}>
          Agregar Producto
        </Button>
      </div>

      {/* Filtros */}
      <Card padding="medium" shadow="small" className="inventory-controls">
        <div className="controls-grid">
          <Input
            id="search"
            label="Buscar"
            placeholder="Buscar productos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<span>🔍</span>}
          />
          <Select
            id="category"
            label="Categoría"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            options={categories.map((c) => ({ label: c, value: c }))}
          />
          <Select
            id="location"
            label="Sede"
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            options={[
              { label: 'Todas', value: 'Todas' },
              ...locations.map((loc) => ({ label: loc.location_name, value: loc.location_name })),
            ]}
          />
        </div>
      </Card>

      {/* Tabla */}
      <Card padding="medium" shadow="small">
        <Table
          columns={columns}
          data={filteredInventory}
          selectable
          selectedRows={selectedRows}
          onSelectionChange={setSelectedRows}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => alert(`Editar ${row.name} (frontend)`)}>Editar</Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.inventoryid)}>
                Eliminar
              </Button>
            </>
          )}
        />
      </Card>
    </div>
  );
};

export default Inventory;
