import { useMemo, useState } from 'react';
import { Button, Modal, Card, Input, Select } from '@/components/common';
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

  const categories = ['Todas', 'Flores', 'Arreglos', 'Accesorios'];

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'Todas' || product.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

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
        imageUrl: payload.imageUrl || '',
      },
    ]);
    setShowModal(false);
  };

  const onEdit = (item) => {
    setEditing(item);
    setShowModal(true);
  };

  const onSaveEdit = (payload) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === editing.id ? { ...p, ...payload, imageUrl: payload.imageUrl || p.imageUrl } : p))
    );
    setEditing(null);
    setShowModal(false);
  };

  const handleDelete = (id) => setProducts((prev) => prev.filter((p) => p.id !== id));

  return (
    <div className="products-page">
      {/* Fila 1: título + botón */}
      <div className="products-header">
        <h1>Productos</h1>
        <Button variant="primary" onClick={() => { setEditing(null); setShowModal(true); }} icon="➕">
          Nuevo Producto
        </Button>
      </div>

      {/* Fila 2: filtros */}
      <div className="products-filters">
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
      </div>

      {/* Grid de tarjetas */}
      <div className="product-grid">
        {filteredProducts.map((p) => (
          <Card key={p.id} className="product-card" padding="small" shadow="small">
            <div className="product-card__image-wrapper">
              {p.imageUrl ? (
                <img className="product-card__image" src={p.imageUrl} alt={p.name} />
              ) : (
                <div className="product-card__image product-card__image--empty">Sin imagen</div>
              )}
            </div>

            <div className="product-card__body">
              <div className="product-card__header-row">
                <h3 className="product-card__title">{p.name}</h3>
                <span className={`status-badge status-badge--${p.status.toLowerCase()}`}>{p.status}</span>
              </div>
              <div className="product-card__meta">
                <span className="product-card__category">{p.category}</span>
                <span className="product-card__price">${Number(p.price).toFixed(2)}</span>
              </div>
              <div className="product-card__stock">Stock: {p.stock}</div>
            </div>

            <div className="product-card__actions">
              <Button size="small" variant="secondary" onClick={() => onEdit(p)}>Editar</Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(p.id)}>Eliminar</Button>
            </div>
          </Card>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="no-results">
          <p>😔 No se encontraron productos</p>
        </div>
      )}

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
