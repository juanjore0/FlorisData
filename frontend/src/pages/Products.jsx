import { useMemo, useState } from 'react';
import { Button, Modal, Card, Table } from '@/components/common';
import ProductForm from '@/components/business/ProductForm';
import '../styles/Products.css';

const Products = () => {
  const [products, setProducts] = useState([
    { id: 1, name: 'Rosas Rojas', category: 'Flores', price: 25.0, stock: 45, imageUrl: '', status: 'Available' },
    { id: 2, name: 'Arreglo Premium', category: 'Arreglos', price: 85.0, stock: 12, imageUrl: '', status: 'Available' },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedRows, setSelectedRows] = useState([]);

  const categories = ['Todas', 'Flores', 'Arreglos', 'Accesorios'];

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'Todas' || product.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  const columns = [
    {
      key: 'imageUrl',
      title: ' ',
      render: (_, row) =>
        row.imageUrl ? (
          <img src={row.imageUrl} alt={row.name} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 8 }} />
        ) : (
          '—'
        ),
    },
    { key: 'name', title: 'Producto' },
    { key: 'category', title: 'Categoría' },
    { key: 'stock', title: 'Stock' },
    { key: 'price', title: 'Precio', render: (v) => `$${Number(v).toFixed(2)}` },
    {
      key: 'status',
      title: 'Estado',
      render: (v) => <span className={`status-badge status-badge--${String(v).toLowerCase()}`}>{v}</span>,
    },
  ];

  const onCreate = (payload) => {
    setProducts((prev) => [
      ...prev,
      {
        id: prev.length + 1,
        name: payload.name,
        category: payload.category,
        price: payload.price,
        stock: payload.stock ?? 0,
        status: payload.status ?? 'Available',
        imageUrl: payload.imageUrl || '', // URL temporal por ahora
      },
    ]);
    setShowModal(false);
  };

  const onEdit = (row) => {
    setEditing(row);
    setShowModal(true);
  };

  const onSaveEdit = (payload) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === editing.id
          ? { ...p, ...payload, imageUrl: payload.imageUrl || p.imageUrl }
          : p
      )
    );
    setEditing(null);
    setShowModal(false);
  };

  const handleDelete = (id) => setProducts((prev) => prev.filter((p) => p.id !== id));

  return (
    <div className="products-page">
      <div className="products-header">
        <h1>Productos</h1>
        <div style={{ display: 'flex', gap: '.5rem' }}>
          <input
            type="text"
            placeholder="Buscar productos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="category-select"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <Button variant="primary" onClick={() => { setEditing(null); setShowModal(true); }} icon="➕">
            Nuevo Producto
          </Button>
        </div>
      </div>

      <Card padding="medium" shadow="small">
        <Table
          columns={columns}
          data={filteredProducts}
          selectable
          selectedRows={selectedRows}
          onSelectionChange={setSelectedRows}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => onEdit(row)}>
                Editar
              </Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.id)}>
                Eliminar
              </Button>
            </>
          )}
        />
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditing(null); }}
        title={editing ? 'Editar Producto' : 'Nuevo Producto'}
      >
        <ProductForm
          initialValues={editing || undefined}
          onSubmit={editing ? onSaveEdit : onCreate}
          onCancel={() => { setShowModal(false); setEditing(null); }}
          mode={editing ? 'edit' : 'create'}
        />
      </Modal>
    </div>
  );
};

export default Products;
