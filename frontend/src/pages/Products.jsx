import { useMemo, useState, useEffect } from 'react';
import { Button, Modal, Card, Input, Select } from '@/components/common';
import ProductForm from '@/components/business/ProductForm';
import { getProducts, createProduct, updateProduct, deleteProduct, getCategories } from '@/api';
import '../styles/Products.css';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  // 🔹 Cargar productos y categorías al montar
  useEffect(() => {
    loadProducts();
    loadCategories();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await getProducts();
      setProducts(data);
    } catch (error) {
      console.error('Error cargando productos:', error);
      alert('Error al cargar productos');
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(['Todas', ...data.map((c) => c.name || c.category)]); // según tu backend
    } catch (error) {
      console.error('Error cargando categorías:', error);
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.productname.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'Todas' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  const onCreate = async (payload) => {
    try {
      await createProduct(payload);
      await loadProducts();
      setShowModal(false);
      alert('Producto creado exitosamente');
    } catch (error) {
      console.error('Error creando producto:', error);
      alert('Error al crear producto');
    }
  };

  const onEdit = (item) => {
    setEditing(item);
    setShowModal(true);
  };

  const onSaveEdit = async (payload) => {
    try {
      await updateProduct(editing.productid, payload);
      await loadProducts();
      setEditing(null);
      setShowModal(false);
      alert('Producto actualizado exitosamente');
    } catch (error) {
      console.error('Error actualizando producto:', error);
      alert('Error al actualizar producto');
    }
  };

  const handleDelete = async (productid) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este producto?')) {
      try {
        await deleteProduct(productid);
        await loadProducts();
        alert('Producto eliminado exitosamente');
      } catch (error) {
        console.error('Error eliminando producto:', error);
        alert('Error al eliminar producto');
      }
    }
  };

  if (loading) {
    return (
      <div className="products-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando productos...</p>
        </div>
      </div>
    );
  }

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
          options={categories.map((c) => ({ label: c, value: c }))}
        />
      </div>

      <div className="product-grid">
        {filteredProducts.map((p) => (
          <Card key={p.productid} className="product-card" padding="small" shadow="small">
            <div className="product-card__image-wrapper">
              {p.imageUrl ? (
                <img
                  className="product-card__image"
                  src={p.imageUrl.startsWith('http') ? p.imageUrl : `http://localhost:5000${p.imageUrl}`}
                  alt={p.productname}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div
                className="product-card__image product-card__image--empty"
                style={{ display: p.imageUrl ? 'none' : 'flex' }}
              >
                Sin imagen
              </div>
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

      {filteredProducts.length === 0 && !loading && (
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
          categories={categories.filter((c) => c !== 'Todas')} // ✅ dinámicas
          states={['Disponible', 'No disponible']}
        />
      </Modal>
    </div>
  );
};

export default Products;
