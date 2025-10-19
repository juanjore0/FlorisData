import { useMemo, useState } from 'react';
import { Button, Modal, Card, Input, Select } from '@/components/common';
import ProductForm from '@/components/business/ProductForm';
import '../styles/Products.css';

const Products = () => {
  // Mock inicial alineado con la BD
  const [products, setProducts] = useState([
    { productid: 1, productname: 'Rosas Rojas', description: 'Clásicas y frescas', price: 25.0, category: 'Flowers', state: 'Available', imageUrl: '' },
    { productid: 2, productname: 'Arreglo Premium', description: 'Ideal para eventos', price: 85.0, category: 'Arrangements', state: 'Available', imageUrl: '' },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const CATEGORY_OPTIONS = ['All', 'Flowers', 'Arrangements', 'Accessories'];

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.productname.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  const onCreate = (payload) => {
    setProducts((prev) => [
      ...prev,
      {
        productid: prev.length ? Math.max(...prev.map((x) => x.productid)) + 1 : 1,
        productname: payload.productname,
        description: payload.description || '',
        price: payload.price,
        category: payload.category,
        state: payload.state,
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
      prev.map((p) =>
        p.productid === editing.productid
          ? {
              ...p,
              productname: payload.productname,
              description: payload.description || '',
              price: payload.price,
              category: payload.category,
              state: payload.state,
              imageUrl: payload.imageUrl || p.imageUrl,
            }
          : p
      )
    );
    setEditing(null);
    setShowModal(false);
  };

  const handleDelete = (productid) => setProducts((prev) => prev.filter((p) => p.productid !== productid));

  return (
    <div className="products-page">
      <div className="products-header">
        <h1>Productos</h1>
        <Button variant="primary" onClick={() => { setEditing(null); setShowModal(true); }} icon="➕">
          Nuevo Producto
        </Button>
      </div>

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
          options={CATEGORY_OPTIONS.map((c) => ({ label: c, value: c }))}
        />
      </div>

      <div className="product-grid">
        {filteredProducts.map((p) => (
          <Card key={p.productid} className="product-card" padding="small" shadow="small">
            <div className="product-card__image-wrapper">
              {p.imageUrl ? (
                <img className="product-card__image" src={p.imageUrl} alt={p.productname} />
              ) : (
                <div className="product-card__image product-card__image--empty">Sin imagen</div>
              )}
            </div>

            <div className="product-card__body">
              <div className="product-card__header-row">
                <h3 className="product-card__title">{p.productname}</h3>
                <span className={`status-badge status-badge--${p.state.toLowerCase()}`}>{p.state}</span>
              </div>
              <div className="product-card__meta">
                <span className="product-card__category">{p.category}</span>
                <span className="product-card__price">${Number(p.price).toFixed(2)}</span>
              </div>
              {p.description && (
                <div className="product-card__stock" style={{ color: '#6b7280' }}>
                  {p.description.length > 90 ? p.description.slice(0, 90) + '…' : p.description}
                </div>
              )}
            </div>

            <div className="product-card__actions">
              <Button size="small" variant="secondary" onClick={() => onEdit(p)}>Editar</Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(p.productid)}>Eliminar</Button>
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
          categories={['Flowers', 'Arrangements', 'Accessories']}
          states={['Available', 'Unavailable']}
        />
      </Modal>
    </div>
  );
};

export default Products;
