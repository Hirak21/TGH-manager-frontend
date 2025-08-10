import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  X,
  Coffee,
  Shirt,
  Car,
  Gamepad2,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { servicesAPI } from '../lib/api';
import { useToast } from '../components/ui/toast';

const DEFAULT_SERVICES = [
  { name: 'Food & Dining', icon: Coffee, description: 'Meals and refreshments', price: 200 },
  { name: 'Laundry', icon: Shirt, description: 'Washing and cleaning services', price: 100 },
  { name: 'Transport', icon: Car, description: 'Local transportation', price: 300 },
  { name: 'Entertainment', icon: Gamepad2, description: 'Games and activities', price: 150 }
];

const Services = () => {
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingService, setEditingService] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'other'
  });
  const { addToast } = useToast();

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setIsLoading(true);
      const response = await servicesAPI.getAll();
      setServices(response.data.data);
    } catch (error) {
      console.error('Error fetching services:', error);
      addToast({
        title: 'Error',
        description: 'Failed to load services',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      category: 'other'
    });
    setEditingService(null);
    setIsCreating(false);
  };

  const startEdit = (service) => {
    setFormData({
      name: service.name,
      description: service.description,
      price: service.price.toString(),
      category: service.category
    });
    setEditingService(service._id);
    setIsCreating(false);
  };

  const startCreate = () => {
    resetForm();
    setIsCreating(true);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.price) {
      addToast({
        title: 'Validation Error',
        description: 'Service name and price are required',
        variant: 'destructive'
      });
      return;
    }

    try {
      const serviceData = {
        ...formData,
        price: parseFloat(formData.price)
      };

      if (editingService) {
        await servicesAPI.update(editingService, serviceData);
        addToast({
          title: 'Service Updated',
          description: 'Service has been updated successfully',
          variant: 'success'
        });
      } else {
        await servicesAPI.create(serviceData);
        addToast({
          title: 'Service Created',
          description: 'New service has been added successfully',
          variant: 'success'
        });
      }

      resetForm();
      fetchServices();
    } catch (error) {
      console.error('Error saving service:', error);
      addToast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save service',
        variant: 'destructive'
      });
    }
  };

  const handleDelete = async (serviceId) => {
    if (!confirm('Are you sure you want to delete this service?')) {
      return;
    }

    try {
      await servicesAPI.delete(serviceId);
      addToast({
        title: 'Service Deleted',
        description: 'Service has been removed successfully',
        variant: 'success'
      });
      fetchServices();
    } catch (error) {
      console.error('Error deleting service:', error);
      addToast({
        title: 'Error',
        description: 'Failed to delete service',
        variant: 'destructive'
      });
    }
  };

  const getServiceIcon = (category) => {
    const iconMap = {
      food: Coffee,
      laundry: Shirt,
      transport: Car,
      entertainment: Gamepad2
    };
    
    const IconComponent = iconMap[category] || Coffee;
    return <IconComponent className="w-5 h-5" />;
  };

  const getCategoryBadge = (category) => {
    const variants = {
      food: 'default',
      laundry: 'secondary',
      transport: 'outline',
      entertainment: 'destructive',
      other: 'secondary'
    };
    
    return (
      <Badge variant={variants[category] || 'secondary'}>
        {category.charAt(0).toUpperCase() + category.slice(1)}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Services</h1>
            <p className="text-muted-foreground">Manage additional services for guests</p>
          </div>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-20"></div>
                <div className="h-3 bg-muted rounded w-32"></div>
              </CardHeader>
              <CardContent>
                <div className="h-6 bg-muted rounded w-16"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Services</h1>
          <p className="text-muted-foreground">
            Manage additional services that can be added to guest bookings
          </p>
        </div>
        <Button onClick={startCreate} className="guest-house-gradient">
          <Plus className="w-4 h-4 mr-2" />
          Add Service
        </Button>
      </div>

      {/* Create/Edit Form */}
      {(isCreating || editingService) && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle>
              {editingService ? 'Edit Service' : 'Create New Service'}
            </CardTitle>
            <CardDescription>
              {editingService 
                ? 'Update the service details below' 
                : 'Add a new service that guests can book'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="serviceName">Service Name *</Label>
                <Input
                  id="serviceName"
                  placeholder="Enter service name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="servicePrice">Price (₹) *</Label>
                <Input
                  id="servicePrice"
                  type="number"
                  placeholder="0"
                  value={formData.price}
                  onChange={(e) => handleInputChange('price', e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="serviceDescription">Description</Label>
              <Input
                id="serviceDescription"
                placeholder="Brief description of the service"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="serviceCategory">Category</Label>
              <select
                id="serviceCategory"
                className="w-full p-2 border border-input rounded-md bg-background"
                value={formData.category}
                onChange={(e) => handleInputChange('category', e.target.value)}
              >
                <option value="food">Food & Dining</option>
                <option value="laundry">Laundry</option>
                <option value="transport">Transport</option>
                <option value="entertainment">Entertainment</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="flex space-x-2">
              <Button onClick={handleSubmit} className="guest-house-gradient">
                <Save className="w-4 h-4 mr-2" />
                {editingService ? 'Update Service' : 'Create Service'}
              </Button>
              <Button variant="outline" onClick={resetForm}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Services Grid */}
      {services.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Services Available</h3>
            <p className="text-muted-foreground mb-4">
              Start by adding services that guests can book along with their stay.
            </p>
            <Button onClick={startCreate}>
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Service
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <Card key={service._id} className="hover-lift">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                      {getServiceIcon(service.category)}
                    </div>
                    <div>
                      <CardTitle className="text-lg">{service.name}</CardTitle>
                      {getCategoryBadge(service.category)}
                    </div>
                  </div>
                  <div className="flex space-x-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEdit(service)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(service._id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    {service.description || 'No description provided'}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold">₹{service.price}</span>
                    <Badge variant="outline" className="text-xs">
                      Per service
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Quick Setup */}
      {services.length === 0 && !isCreating && (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5" />
              <span>Quick Setup</span>
            </CardTitle>
            <CardDescription>
              Get started quickly with these common guest house services
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              {DEFAULT_SERVICES.map((service, index) => {
                const IconComponent = service.icon;
                return (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                    onClick={() => {
                      setFormData({
                        name: service.name,
                        description: service.description,
                        price: service.price.toString(),
                        category: service.name.toLowerCase().includes('food') ? 'food' :
                                 service.name.toLowerCase().includes('laundry') ? 'laundry' :
                                 service.name.toLowerCase().includes('transport') ? 'transport' :
                                 service.name.toLowerCase().includes('entertainment') ? 'entertainment' : 'other'
                      });
                      setIsCreating(true);
                    }}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-medium">{service.name}</p>
                        <p className="text-sm text-muted-foreground">{service.description}</p>
                      </div>
                    </div>
                    <span className="font-semibold">₹{service.price}</span>
                  </div>
                );
              })}
            </div>
            <Alert className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Click on any service above to add it with default settings. You can customize the details before saving.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Services;

