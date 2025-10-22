import { useState } from 'react';
import { Button, Input, Select, FormGroup } from '@/components/common';
import { uploadImage } from '@/api';

const ProductForm = ({ initialValues, onSubmit, onCancel, mode, categories, states }) => {
  const [formData, setFormData] = useState({
    productname: initialValues?.productname || '',
    description: initialValues?.description || '',
    price: initialValues?.price || '',
    category: initialValues?.category || categories[0] || '',
    state: initialValues?.state || states[0] || '',
    imageUrl: initialValues?.imageUrl || ''
  });

  const [selectedImage, setSelectedImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(initialValues?.imageUrl || '');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      
      // Crear preview local
      const reader = new FileReader();
      reader.onload = (e) => setPreviewUrl(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);

    try {
      let finalImageUrl = formData.imageUrl;

      // Si hay una nueva imagen seleccionada, subirla
      if (selectedImage) {
        const uploadResult = await uploadImage(selectedImage);
        finalImageUrl = `http://localhost:5000${uploadResult.url}`;
      }

      // Enviar datos del producto con la URL de la imagen
      onSubmit({
        ...formData,
        price: parseFloat(formData.price),
        imageUrl: finalImageUrl
      });
      
    } catch (error) {
      console.error('Error al procesar el formulario:', error);
      alert('Error al subir la imagen. Intenta de nuevo.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="product-form">
      <FormGroup>
        <Input
          id="productname"
          name="productname"
          label="Nombre del Producto"
          value={formData.productname}
          onChange={handleChange}
          required
        />
      </FormGroup>

      <FormGroup>
        <Input
          id="description"
          name="description"
          label="Descripción"
          value={formData.description}
          onChange={handleChange}
          multiline
          rows={3}
        />
      </FormGroup>

      <FormGroup>
        <Input
          id="price"
          name="price"
          label="Precio"
          type="number"
          step="0.01"
          min="0"
          value={formData.price}
          onChange={handleChange}
          required
        />
      </FormGroup>

      <FormGroup>
        <Select
          id="category"
          name="category"
          label="Categoría"
          value={formData.category}
          onChange={handleChange}
          options={categories.map(cat => ({ label: cat, value: cat }))}
        />
      </FormGroup>

      <FormGroup>
        <Select
          id="state"
          name="state"
          label="Estado"
          value={formData.state}
          onChange={handleChange}
          options={states.map(state => ({ label: state, value: state }))}
        />
      </FormGroup>

      <FormGroup>
        <label htmlFor="image" className="input-label">
          Imagen del Producto
        </label>
        <input
          id="image"
          name="image"
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          className="file-input"
        />
        
        {previewUrl && (
          <div className="image-preview">
            <img 
              src={previewUrl} 
              alt="Preview" 
              style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'cover', marginTop: '10px' }}
            />
          </div>
        )}
      </FormGroup>

      <div className="form-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" disabled={uploading}>
          {uploading ? 'Subiendo...' : (mode === 'edit' ? 'Actualizar' : 'Crear')}
        </Button>
      </div>
    </form>
  );
};

export default ProductForm;
