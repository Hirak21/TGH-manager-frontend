import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  Trash2,
  Calendar,
  Users,
  DollarSign,
  CheckCircle,
  Clock,
  AlertCircle,
  Mail,
  Phone,
  Building2,
  ShoppingCart,
  Receipt
} from 'lucide-react';
import { bookingsAPI, servicesAPI } from '../lib/api';
import { useToast } from '../components/ui/toast';

const Bookings = () => {
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutServices, setCheckoutServices] = useState([]);
  const navigate = useNavigate();
  const { addToast } = useToast();

  useEffect(() => {
    fetchBookings();
    fetchServices();
  }, []);

  const fetchBookings = async () => {
    try {
      setIsLoading(true);
      const response = await bookingsAPI.getAll();
      setBookings(response.data.data);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      addToast({
        title: 'Error',
        description: 'Failed to load bookings',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      const response = await servicesAPI.getAll();
      setServices(response.data.data);
    } catch (error) {
      console.error('Error fetching services:', error);
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      'pending': 'secondary',
      'confirmed': 'default',
      'checked-in': 'default',
      'checked-out': 'outline',
      'cancelled': 'destructive'
    };
    
    const colors = {
      'pending': 'bg-yellow-100 text-yellow-800',
      'confirmed': 'bg-blue-100 text-blue-800',
      'checked-in': 'bg-green-100 text-green-800',
      'checked-out': 'bg-gray-100 text-gray-800',
      'cancelled': 'bg-red-100 text-red-800'
    };
    
    return (
      <Badge variant={variants[status] || 'secondary'} className={colors[status]}>
        {status.replace('-', ' ').toUpperCase()}
      </Badge>
    );
  };

  const getPaymentBadge = (status) => {
    const variants = {
      'pending': 'destructive',
      'partial': 'secondary',
      'paid': 'default'
    };
    
    return (
      <Badge variant={variants[status] || 'secondary'}>
        {status.toUpperCase()}
      </Badge>
    );
  };

  const filteredBookings = bookings.filter(booking => {
    const matchesSearch = 
      booking.guest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.bookingId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.guest.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || booking.bookingStatus === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleCheckIn = async (bookingId) => {
    try {
      await bookingsAPI.checkIn(bookingId, {});
      addToast({
        title: 'Check-in Successful',
        description: 'Guest has been checked in successfully',
        variant: 'success'
      });
      fetchBookings();
    } catch (error) {
      console.error('Check-in error:', error);
      addToast({
        title: 'Check-in Failed',
        description: error.response?.data?.message || 'Failed to check in guest',
        variant: 'destructive'
      });
    }
  };

  const handleSendCheckInLink = async (bookingId) => {
    try {
      await bookingsAPI.sendCheckInLink(bookingId);
      addToast({
        title: 'Check-in Link Sent',
        description: 'Check-in link has been sent to guest email',
        variant: 'success'
      });
    } catch (error) {
      console.error('Send link error:', error);
      addToast({
        title: 'Failed to Send Link',
        description: error.response?.data?.message || 'Failed to send check-in link',
        variant: 'destructive'
      });
    }
  };

  const startCheckout = (booking) => {
    setSelectedBooking(booking);
    setCheckoutServices([]);
    setShowCheckout(true);
  };

  const addServiceToCheckout = (serviceId) => {
    const service = services.find(s => s._id === serviceId);
    if (service) {
      const existingService = checkoutServices.find(s => s.serviceId === serviceId);
      if (existingService) {
        setCheckoutServices(prev => 
          prev.map(s => 
            s.serviceId === serviceId 
              ? { ...s, quantity: s.quantity + 1 }
              : s
          )
        );
      } else {
        setCheckoutServices(prev => [...prev, {
          serviceId,
          name: service.name,
          price: service.price,
          quantity: 1
        }]);
      }
    }
  };

  const removeServiceFromCheckout = (serviceId) => {
    setCheckoutServices(prev => prev.filter(s => s.serviceId !== serviceId));
  };

  const updateServiceQuantity = (serviceId, quantity) => {
    if (quantity <= 0) {
      removeServiceFromCheckout(serviceId);
    } else {
      setCheckoutServices(prev => 
        prev.map(s => 
          s.serviceId === serviceId 
            ? { ...s, quantity }
            : s
        )
      );
    }
  };

  const calculateCheckoutTotal = () => {
    const servicesTotal = checkoutServices.reduce((sum, service) => 
      sum + (service.price * service.quantity), 0
    );
    return selectedBooking.totalAmount + servicesTotal;
  };

  const handleCheckout = async () => {
    try {
      const checkoutData = {
        additionalServices: checkoutServices,
        finalAmount: calculateCheckoutTotal()
      };
      
      await bookingsAPI.checkOut(selectedBooking._id, checkoutData);
      
      addToast({
        title: 'Checkout Completed',
        description: 'Guest checkout has been processed successfully',
        variant: 'success'
      });
      
      setShowCheckout(false);
      setSelectedBooking(null);
      setCheckoutServices([]);
      fetchBookings();
    } catch (error) {
      console.error('Checkout error:', error);
      addToast({
        title: 'Checkout Failed',
        description: error.response?.data?.message || 'Failed to process checkout',
        variant: 'destructive'
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Bookings</h1>
            <p className="text-muted-foreground">Manage guest bookings and reservations</p>
          </div>
        </div>
        
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded w-32"></div>
                    <div className="h-3 bg-muted rounded w-48"></div>
                  </div>
                  <div className="h-6 bg-muted rounded w-20"></div>
                </div>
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
          <h1 className="text-3xl font-bold tracking-tight">Bookings</h1>
          <p className="text-muted-foreground">
            Manage guest bookings and reservations
          </p>
        </div>
        <Button onClick={() => navigate('/dashboard/bookings/new')} className="guest-house-gradient">
          <Plus className="w-4 h-4 mr-2" />
          New Booking
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by guest name, booking ID, or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full md:w-48">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="checked-in">Checked In</SelectItem>
                  <SelectItem value="checked-out">Checked Out</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Bookings Found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm || statusFilter !== 'all' 
                ? 'No bookings match your current filters.' 
                : 'Start by creating your first booking.'
              }
            </p>
            {!searchTerm && statusFilter === 'all' && (
              <Button onClick={() => navigate('/dashboard/bookings/new')}>
                <Plus className="w-4 h-4 mr-2" />
                Create Booking
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <Card key={booking._id} className="hover-lift">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      <Users className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">{booking.guest.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {booking.bookingId} • {booking.guest.email}
                      </p>
                      <div className="flex items-center space-x-2 mt-1">
                        <Phone className="w-3 h-3" />
                        <span className="text-xs">{booking.guest.phone}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    {getStatusBadge(booking.bookingStatus)}
                    {getPaymentBadge(booking.paymentStatus)}
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Check-in</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(booking.checkInDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  
                  {booking.checkOutDate && (
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Check-out</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(booking.checkOutDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-2">
                    <DollarSign className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Amount</p>
                      <p className="text-xs text-muted-foreground">₹{booking.totalAmount}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">
                      {booking.rooms.map(room => {
                        const roomNames = { deluxe: 'Deluxe', standard: 'Standard' };
                        return `${roomNames[room.roomType] || room.roomType} (${room.quantity})`;
                      }).join(', ')}
                    </span>
                  </div>
                  
                  <div className="flex space-x-2">
                    {booking.bookingStatus === 'confirmed' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendCheckInLink(booking._id)}
                        >
                          <Mail className="w-4 h-4 mr-1" />
                          Send Link
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCheckIn(booking._id)}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Check In
                        </Button>
                      </>
                    )}
                    
                    {booking.bookingStatus === 'checked-in' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startCheckout(booking)}
                      >
                        <Receipt className="w-4 h-4 mr-1" />
                        Checkout
                      </Button>
                    )}
                    
                    <Button variant="ghost" size="sm">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && selectedBooking && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Receipt className="w-5 h-5" />
                <span>Guest Checkout</span>
              </CardTitle>
              <CardDescription>
                Finalize the bill and complete checkout for {selectedBooking.guest.name}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Booking Summary */}
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Booking Details</h4>
                <div className="grid md:grid-cols-2 gap-2 text-sm">
                  <div>Booking ID: {selectedBooking.bookingId}</div>
                  <div>Guest: {selectedBooking.guest.name}</div>
                  <div>Check-in: {new Date(selectedBooking.checkInDate).toLocaleDateString()}</div>
                  <div>Room Amount: ₹{selectedBooking.totalAmount}</div>
                </div>
              </div>

              {/* Add Services */}
              <div>
                <h4 className="font-semibold mb-3">Add Services</h4>
                <div className="grid gap-2">
                  {services.map((service) => (
                    <div key={service._id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{service.name}</p>
                        <p className="text-sm text-muted-foreground">₹{service.price}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addServiceToCheckout(service._id)}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Selected Services */}
              {checkoutServices.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-3">Selected Services</h4>
                  <div className="space-y-2">
                    {checkoutServices.map((service) => (
                      <div key={service.serviceId} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div>
                          <p className="font-medium">{service.name}</p>
                          <p className="text-sm text-muted-foreground">₹{service.price} each</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateServiceQuantity(service.serviceId, service.quantity - 1)}
                          >
                            -
                          </Button>
                          <span className="w-8 text-center">{service.quantity}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateServiceQuantity(service.serviceId, service.quantity + 1)}
                          >
                            +
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeServiceFromCheckout(service.serviceId)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Total */}
              <div className="border-t pt-4">
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total Amount:</span>
                  <span>₹{calculateCheckoutTotal()}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-2">
                <Button onClick={handleCheckout} className="flex-1 guest-house-gradient">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Complete Checkout
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setShowCheckout(false);
                    setSelectedBooking(null);
                    setCheckoutServices([]);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Bookings;

