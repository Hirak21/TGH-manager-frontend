import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  Calendar, 
  Users, 
  Plus, 
  Minus, 
  Clock,
  Building2,
  Mail,
  Phone,
  ArrowLeft,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { bookingsAPI } from '../lib/api';
import { useToast } from '../components/ui/toast';

const ROOM_CONFIG = {
  night: {
    deluxe: { 
      name: 'Deluxe Room', 
      totalInventory: 4, 
      occupancies: { single: 1399, double: 1499 }, 
      extra: 500 
    },
    standard: { 
      name: 'Standard Room', 
      totalInventory: 3, 
      occupancies: { single: 899, double: 999 }, 
      extra: 500 
    }
  },
  day: {
    deluxe: { 
      name: 'Deluxe Day Stay', 
      totalInventory: 4, 
      price: 699 
    },
    standard: { 
      name: 'Standard Day Stay', 
      totalInventory: 3, 
      price: 599 
    }
  }
};

const NewBooking = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [bookingData, setBookingData] = useState({
    bookingType: 'night',
    checkInDate: '',
    checkOutDate: '',
    dayStayDate: '',
    rooms: [],
    guest: {
      name: '',
      email: '',
      phone: ''
    },
    paymentMethod: '',
    totalAmount: 0,
    amountPaid: 0
  });

  useEffect(() => {
    calculateTotal();
  }, [bookingData.rooms]);

  const calculateTotal = () => {
    const total = bookingData.rooms.reduce((sum, room) => {
      return sum + (room.quantity * room.pricePerUnit);
    }, 0);
    
    setBookingData(prev => ({
      ...prev,
      totalAmount: total,
      amountPaid: bookingData.paymentMethod === 'UPI' ? total : Math.round(total * 0.3)
    }));
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setBookingData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setBookingData(prev => ({
        ...prev,
        [field]: value
      }));
    }
    
    // Clear error for the field being edited
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const addRoom = (roomType) => {
    const config = ROOM_CONFIG[bookingData.bookingType][roomType];
    const existingRoom = bookingData.rooms.find(r => r.roomType === roomType);
    
    if (existingRoom) {
      setBookingData(prev => ({
        ...prev,
        rooms: prev.rooms.map(room => 
          room.roomType === roomType 
            ? { ...room, quantity: room.quantity + 1 }
            : room
        )
      }));
    } else {
      const newRoom = {
        roomType,
        quantity: 1,
        occupancy: bookingData.bookingType === 'night' ? 'single' : '',
        pricePerUnit: bookingData.bookingType === 'night' 
          ? config.occupancies.single 
          : config.price
      };
      
      setBookingData(prev => ({
        ...prev,
        rooms: [...prev.rooms, newRoom]
      }));
    }
  };

  const removeRoom = (roomType) => {
    setBookingData(prev => ({
      ...prev,
      rooms: prev.rooms.map(room => 
        room.roomType === roomType && room.quantity > 0
          ? { ...room, quantity: room.quantity - 1 }
          : room
      ).filter(room => room.quantity > 0)
    }));
  };

  const updateRoomOccupancy = (roomType, occupancy) => {
    const config = ROOM_CONFIG[bookingData.bookingType][roomType];
    setBookingData(prev => ({
      ...prev,
      rooms: prev.rooms.map(room => 
        room.roomType === roomType
          ? { 
              ...room, 
              occupancy,
              pricePerUnit: config.occupancies[occupancy]
            }
          : room
      )
    }));
  };

  const validateStep = (step) => {
    const newErrors = {};
    
    if (step === 1) {
      if (!bookingData.checkInDate) {
        newErrors.checkInDate = 'Check-in date is required';
      }
      
      if (bookingData.bookingType === 'night' && !bookingData.checkOutDate) {
        newErrors.checkOutDate = 'Check-out date is required';
      }
      
      if (bookingData.bookingType === 'day' && !bookingData.dayStayDate) {
        newErrors.dayStayDate = 'Day stay date is required';
      }
      
      if (bookingData.rooms.length === 0) {
        newErrors.rooms = 'Please select at least one room';
      }
    }
    
    if (step === 2) {
      if (!bookingData.guest.name.trim()) {
        newErrors['guest.name'] = 'Guest name is required';
      }
      
      if (!bookingData.guest.email.trim()) {
        newErrors['guest.email'] = 'Email is required';
      } else if (!/\S+@\S+\.\S+/.test(bookingData.guest.email)) {
        newErrors['guest.email'] = 'Please enter a valid email';
      }
      
      if (!bookingData.guest.phone.trim()) {
        newErrors['guest.phone'] = 'Phone number is required';
      } else if (!/^\d{10}$/.test(bookingData.guest.phone)) {
        newErrors['guest.phone'] = 'Please enter a valid 10-digit phone number';
      }
    }
    
    if (step === 3) {
      if (!bookingData.paymentMethod) {
        newErrors.paymentMethod = 'Please select a payment method';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;
    
    setIsLoading(true);
    
    try {
      // Prepare booking data for API
      const apiData = {
        ...bookingData,
        guest: {
          ...bookingData.guest,
          phone: `+91${bookingData.guest.phone}`,
          numberOfGuests: bookingData.rooms.reduce((sum, room) => sum + room.quantity, 0)
        },
        paymentStatus: bookingData.paymentMethod === 'UPI' ? 'paid' : 'partial',
        bookingStatus: 'confirmed'
      };
      
      const response = await bookingsAPI.create(apiData);
      
      addToast({
        title: 'Booking Created Successfully!',
        description: `Booking ID: ${response.data.data.bookingId}`,
        variant: 'success'
      });
      
      navigate('/dashboard/bookings');
    } catch (error) {
      console.error('Booking creation error:', error);
      addToast({
        title: 'Booking Failed',
        description: error.response?.data?.message || 'Failed to create booking',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex justify-center mb-8">
      {[1, 2, 3].map((step) => (
        <div key={step} className="flex items-center">
          <div className={`
            w-10 h-10 rounded-full flex items-center justify-center font-semibold
            ${currentStep >= step 
              ? 'bg-primary text-primary-foreground' 
              : 'bg-muted text-muted-foreground'
            }
          `}>
            {step}
          </div>
          {step < 3 && (
            <div className={`
              w-16 h-1 mx-2
              ${currentStep > step ? 'bg-primary' : 'bg-muted'}
            `} />
          )}
        </div>
      ))}
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-semibold mb-4">Booking Type & Dates</h3>
        
        {/* Booking Type Toggle */}
        <div className="flex bg-muted rounded-lg p-1 mb-6">
          <Button
            type="button"
            variant={bookingData.bookingType === 'night' ? 'default' : 'ghost'}
            className="flex-1"
            onClick={() => handleInputChange('bookingType', 'night')}
          >
            <Building2 className="w-4 h-4 mr-2" />
            Night Stay
          </Button>
          <Button
            type="button"
            variant={bookingData.bookingType === 'day' ? 'default' : 'ghost'}
            className="flex-1"
            onClick={() => handleInputChange('bookingType', 'day')}
          >
            <Clock className="w-4 h-4 mr-2" />
            Day Stay (6 Hours)
          </Button>
        </div>

        {/* Date Selection */}
        {bookingData.bookingType === 'night' ? (
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <div>
              <Label htmlFor="checkInDate">Check-in Date</Label>
              <Input
                id="checkInDate"
                type="date"
                value={bookingData.checkInDate}
                onChange={(e) => handleInputChange('checkInDate', e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
              {errors.checkInDate && (
                <p className="text-sm text-destructive mt-1">{errors.checkInDate}</p>
              )}
            </div>
            <div>
              <Label htmlFor="checkOutDate">Check-out Date</Label>
              <Input
                id="checkOutDate"
                type="date"
                value={bookingData.checkOutDate}
                onChange={(e) => handleInputChange('checkOutDate', e.target.value)}
                min={bookingData.checkInDate || new Date().toISOString().split('T')[0]}
              />
              {errors.checkOutDate && (
                <p className="text-sm text-destructive mt-1">{errors.checkOutDate}</p>
              )}
            </div>
          </div>
        ) : (
          <div className="mb-6">
            <Label htmlFor="dayStayDate">Select Date</Label>
            <Input
              id="dayStayDate"
              type="date"
              value={bookingData.dayStayDate}
              onChange={(e) => handleInputChange('dayStayDate', e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
            {errors.dayStayDate && (
              <p className="text-sm text-destructive mt-1">{errors.dayStayDate}</p>
            )}
          </div>
        )}
      </div>

      {/* Room Selection */}
      <div>
        <h3 className="text-xl font-semibold mb-4">Select Rooms</h3>
        
        {errors.rooms && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{errors.rooms}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-4">
          {Object.entries(ROOM_CONFIG[bookingData.bookingType]).map(([roomType, config]) => {
            const selectedRoom = bookingData.rooms.find(r => r.roomType === roomType);
            const quantity = selectedRoom?.quantity || 0;
            
            return (
              <Card key={roomType} className="hover-lift">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="text-lg font-semibold">{config.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        Available: {config.totalInventory} rooms
                      </p>
                      <div className="mt-2">
                        {bookingData.bookingType === 'night' ? (
                          <div className="space-y-1">
                            <p className="text-sm">Single: ₹{config.occupancies.single}/night</p>
                            <p className="text-sm">Double: ₹{config.occupancies.double}/night</p>
                          </div>
                        ) : (
                          <p className="text-sm">Price: ₹{config.price} for 6 hours</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeRoom(roomType)}
                        disabled={quantity === 0}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="w-8 text-center font-semibold">{quantity}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => addRoom(roomType)}
                        disabled={quantity >= config.totalInventory}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  {quantity > 0 && bookingData.bookingType === 'night' && (
                    <div>
                      <Label>Occupancy</Label>
                      <Select
                        value={selectedRoom?.occupancy || 'single'}
                        onValueChange={(value) => updateRoomOccupancy(roomType, value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="single">Single (₹{config.occupancies.single})</SelectItem>
                          <SelectItem value="double">Double (₹{config.occupancies.double})</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <h3 className="text-xl font-semibold mb-4">Guest Information</h3>
      
      <div className="space-y-4">
        <div>
          <Label htmlFor="guestName">Guest Name *</Label>
          <div className="relative">
            <Users className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="guestName"
              placeholder="Enter guest name"
              value={bookingData.guest.name}
              onChange={(e) => handleInputChange('guest.name', e.target.value)}
              className="pl-10"
            />
          </div>
          {errors['guest.name'] && (
            <p className="text-sm text-destructive mt-1">{errors['guest.name']}</p>
          )}
        </div>

        <div>
          <Label htmlFor="guestEmail">Email Address *</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="guestEmail"
              type="email"
              placeholder="guest@example.com"
              value={bookingData.guest.email}
              onChange={(e) => handleInputChange('guest.email', e.target.value)}
              className="pl-10"
            />
          </div>
          {errors['guest.email'] && (
            <p className="text-sm text-destructive mt-1">{errors['guest.email']}</p>
          )}
        </div>

        <div>
          <Label htmlFor="guestPhone">Phone Number *</Label>
          <div className="flex">
            <span className="inline-flex items-center px-3 text-sm text-muted-foreground bg-muted border border-r-0 border-input rounded-l-md">
              +91
            </span>
            <Input
              id="guestPhone"
              type="tel"
              placeholder="9876543210"
              value={bookingData.guest.phone}
              onChange={(e) => handleInputChange('guest.phone', e.target.value)}
              className="rounded-l-none"
            />
          </div>
          {errors['guest.phone'] && (
            <p className="text-sm text-destructive mt-1">{errors['guest.phone']}</p>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <h3 className="text-xl font-semibold mb-4">Booking Summary & Payment</h3>
      
      {/* Booking Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Booking Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between">
            <span>Guest Name:</span>
            <span className="font-semibold">{bookingData.guest.name}</span>
          </div>
          <div className="flex justify-between">
            <span>Email:</span>
            <span>{bookingData.guest.email}</span>
          </div>
          <div className="flex justify-between">
            <span>Phone:</span>
            <span>+91{bookingData.guest.phone}</span>
          </div>
          <div className="flex justify-between">
            <span>Booking Type:</span>
            <Badge>{bookingData.bookingType === 'night' ? 'Night Stay' : 'Day Stay'}</Badge>
          </div>
          <div className="flex justify-between">
            <span>Dates:</span>
            <span>
              {bookingData.bookingType === 'night' 
                ? `${bookingData.checkInDate} to ${bookingData.checkOutDate}`
                : bookingData.dayStayDate
              }
            </span>
          </div>
          
          <div className="border-t pt-4">
            <h4 className="font-semibold mb-2">Rooms:</h4>
            {bookingData.rooms.map((room, index) => (
              <div key={index} className="flex justify-between text-sm">
                <span>
                  {ROOM_CONFIG[bookingData.bookingType][room.roomType].name} 
                  {room.occupancy && ` (${room.occupancy})`} × {room.quantity}
                </span>
                <span>₹{room.quantity * room.pricePerUnit}</span>
              </div>
            ))}
          </div>
          
          <div className="border-t pt-4">
            <div className="flex justify-between text-lg font-bold">
              <span>Total Amount:</span>
              <span>₹{bookingData.totalAmount}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Method */}
      <div>
        <Label>Payment Method *</Label>
        {errors.paymentMethod && (
          <p className="text-sm text-destructive mt-1">{errors.paymentMethod}</p>
        )}
        
        <div className="grid md:grid-cols-2 gap-4 mt-2">
          <Card 
            className={`cursor-pointer hover-lift ${
              bookingData.paymentMethod === 'UPI' ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => handleInputChange('paymentMethod', 'UPI')}
          >
            <CardContent className="p-6 text-center">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
              <h4 className="font-semibold">UPI / Online</h4>
              <p className="text-sm text-muted-foreground">Pay full amount now</p>
              <p className="text-lg font-bold mt-2">₹{bookingData.totalAmount}</p>
            </CardContent>
          </Card>
          
          <Card 
            className={`cursor-pointer hover-lift ${
              bookingData.paymentMethod === 'CASH' ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => handleInputChange('paymentMethod', 'CASH')}
          >
            <CardContent className="p-6 text-center">
              <Clock className="w-8 h-8 mx-auto mb-2 text-orange-500" />
              <h4 className="font-semibold">Pay at Arrival</h4>
              <p className="text-sm text-muted-foreground">30% advance now</p>
              <p className="text-lg font-bold mt-2">₹{Math.round(bookingData.totalAmount * 0.3)}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/dashboard')}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Create New Booking</h1>
          <p className="text-muted-foreground">Add a new guest booking to the system</p>
        </div>
      </div>

      <Card className="shadow-xl">
        <CardHeader>
          <CardTitle>New Booking</CardTitle>
          <CardDescription>
            Step {currentStep} of 3: {
              currentStep === 1 ? 'Booking Details' :
              currentStep === 2 ? 'Guest Information' :
              'Summary & Payment'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {renderStepIndicator()}
          
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          
          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 1}
            >
              Previous
            </Button>
            
            {currentStep < 3 ? (
              <Button onClick={nextStep}>
                Next
              </Button>
            ) : (
              <Button 
                onClick={handleSubmit}
                disabled={isLoading}
                className="guest-house-gradient"
              >
                {isLoading ? 'Creating Booking...' : 'Create Booking'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NewBooking;

