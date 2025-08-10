import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Checkbox } from '../components/ui/checkbox';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  Calendar, 
  Users, 
  Upload,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowLeft,
  MapPin,
  Phone,
  Mail,
  FileText,
  Building2
} from 'lucide-react';
import { bookingsAPI } from '../lib/api';
import { useToast } from '../components/ui/toast';

const RELATIONSHIP_OPTIONS = [
  { value: 'family', label: 'Family' },
  { value: 'friends', label: 'Friends' },
  { value: 'colleagues', label: 'Colleagues' },
  { value: 'other', label: 'Other' }
];

const ID_CARD_TYPES = [
  { value: 'passport', label: 'Passport' },
  { value: 'drivers_license', label: "Driver's License" },
  { value: 'national_id', label: 'National ID' },
  { value: 'other', label: 'Other' }
];

const CheckIn = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [booking, setBooking] = useState(null);
  
  const [formData, setFormData] = useState({
    // Pre-filled from booking
    guestName: '',
    checkInDate: '',
    checkOutDate: '',
    
    // Form fields
    numberOfGuests: '1',
    relationshipWithGuests: '',
    
    // Address
    city: '',
    nationality: '',
    state: '',
    zipCode: '',

    // ID
    idCardType: '',
    idCardTypeOther: '',
    idFile: null,
    
    // Emergency Contact (Optional)
    emergencyContactName: '',
    emergencyContactEmail: '',
    emergencyContactPhone: '',
    
    // Agreement
    termsAgreed: false
  });

  useEffect(() => {
    if (bookingId) {
      fetchBookingDetails();
    }
  }, [bookingId]);

  const fetchBookingDetails = async () => {
    try {
      setIsLoading(true);
      const response = await bookingsAPI.getById(bookingId);
      const bookingData = response.data.data;
      
      setBooking(bookingData);
      setFormData(prev => ({
        ...prev,
        guestName: bookingData.guest.name,
        checkInDate: new Date(bookingData.checkInDate).toLocaleDateString(),
        checkOutDate: bookingData.checkOutDate 
          ? new Date(bookingData.checkOutDate).toLocaleDateString() 
          : '',
        numberOfGuests: bookingData.guest.numberOfGuests?.toString() || '1',
        // Pre-fill any existing data
        relationshipWithGuests: bookingData.guest.relationshipWithGuests || '',
        city: bookingData.guest.city || '',
        nationality: bookingData.guest.nationality || '',
        state: bookingData.guest.state || '',
        zipCode: bookingData.guest.zipCode || '',
        idCardType: bookingData.guest.idCardType || '',
        idCardTypeOther: bookingData.guest.idCardTypeOther || '',
        emergencyContactName: bookingData.guest.emergencyContactName || '',
        emergencyContactEmail: bookingData.guest.emergencyContactEmail || '',
        emergencyContactPhone: bookingData.guest.emergencyContactPhone || ''
      }));
      
      setCurrentStep(2); // Skip booking ID step since we have it
    } catch (error) {
      console.error('Error fetching booking:', error);
      addToast({
        title: 'Booking Not Found',
        description: 'The booking ID could not be found or is invalid.',
        variant: 'destructive'
      });
      setCurrentStep(1); // Show booking ID input
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error for the field being edited
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type and size
      const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
      const maxSize = 5 * 1024 * 1024; // 5MB
      
      if (!allowedTypes.includes(file.type)) {
        setErrors(prev => ({ ...prev, idFile: 'File must be JPG, PNG, or PDF.' }));
        return;
      }
      
      if (file.size > maxSize) {
        setErrors(prev => ({ ...prev, idFile: 'File size must be under 5MB.' }));
        return;
      }
      
      handleInputChange('idFile', {
        name: file.name,
        type: file.type,
        size: file.size
      });
    } else {
      handleInputChange('idFile', null);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    // Number of guests
    const numGuests = parseInt(formData.numberOfGuests);
    if (!formData.numberOfGuests) {
      newErrors.numberOfGuests = 'Number of guests is required.';
    } else if (isNaN(numGuests) || numGuests < 1 || numGuests > 10) {
      newErrors.numberOfGuests = 'Guests must be between 1 and 10.';
    }
    
    if (numGuests > 1 && !formData.relationshipWithGuests) {
      newErrors.relationshipWithGuests = 'Relationship is required for multiple guests.';
    }

    // Address
    if (!formData.city.trim()) newErrors.city = 'City / Locality is required.';
    if (!formData.nationality.trim()) newErrors.nationality = 'Nationality is required.';
    if (!formData.state.trim()) newErrors.state = 'State is required.';
    if (!/^\d{6}$/.test(formData.zipCode)) {
      newErrors.zipCode = 'A valid 6-digit zip code is required.';
    }

    // ID
    if (!formData.idCardType) newErrors.idCardType = 'ID card type is required.';
    if (formData.idCardType === 'other' && !formData.idCardTypeOther.trim()) {
      newErrors.idCardTypeOther = 'Please specify the ID card type.';
    }
    if (!formData.idFile) {
      newErrors.idFile = 'ID document upload is required.';
    }
    
    // Emergency Contact (Optional fields validation)
    if (formData.emergencyContactEmail && !/\S+@\S+\.\S+/.test(formData.emergencyContactEmail)) {
      newErrors.emergencyContactEmail = 'Please enter a valid email address.';
    }
    if (formData.emergencyContactPhone && !/^\+91\d{10}$/.test(formData.emergencyContactPhone)) {
      newErrors.emergencyContactPhone = 'Must be a 10-digit number starting with +91.';
    }

    // Terms
    if (!formData.termsAgreed) newErrors.termsAgreed = 'You must agree to the terms.';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    
    try {
      const submitData = {
        guest: {
          numberOfGuests: parseInt(formData.numberOfGuests),
          relationshipWithGuests: formData.relationshipWithGuests,
          city: formData.city,
          nationality: formData.nationality,
          state: formData.state,
          zipCode: formData.zipCode,
          idCardType: formData.idCardType,
          idCardTypeOther: formData.idCardTypeOther,
          idFile: formData.idFile,
          emergencyContactName: formData.emergencyContactName,
          emergencyContactEmail: formData.emergencyContactEmail,
          emergencyContactPhone: formData.emergencyContactPhone
        },
        termsAgreed: formData.termsAgreed
      };
      
      await bookingsAPI.checkIn(bookingId, submitData);
      
      setCurrentStep(4); // Success step
      
      addToast({
        title: 'Check-in Completed!',
        description: 'Guest check-in has been successfully processed.',
        variant: 'success'
      });
    } catch (error) {
      console.error('Check-in error:', error);
      addToast({
        title: 'Check-in Failed',
        description: error.response?.data?.message || 'Failed to complete check-in',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderError = (field) => errors[field] && (
    <p className="text-sm text-destructive flex items-center gap-1 mt-1">
      <AlertCircle className="h-4 w-4" /> {errors[field]}
    </p>
  );

  const renderBookingIdStep = () => (
    <Card className="shadow-xl">
      <CardHeader className="text-center">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-8 h-8 text-primary" />
        </div>
        <CardTitle>Guest Check-in</CardTitle>
        <CardDescription>Enter your booking ID to begin the check-in process</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <Label htmlFor="bookingIdInput">Booking ID</Label>
            <Input
              id="bookingIdInput"
              placeholder="Enter your booking ID (e.g., GH123456)"
              className="text-center text-lg"
            />
          </div>
          <Button className="w-full guest-house-gradient">
            Continue
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderFormStep = () => (
    <Card className="shadow-xl">
      <CardHeader>
        <CardTitle>Complete Your Check-in</CardTitle>
        <CardDescription>
          Please provide the required information to complete your check-in
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Booking Information */}
        <div className="bg-muted/50 p-4 rounded-lg">
          <h3 className="font-semibold mb-2">Booking Information</h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Guest Name:</span>
              <p className="font-medium">{formData.guestName}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Booking ID:</span>
              <p className="font-medium">{bookingId}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Check-in Date:</span>
              <p className="font-medium">{formData.checkInDate}</p>
            </div>
            {formData.checkOutDate && (
              <div>
                <span className="text-muted-foreground">Check-out Date:</span>
                <p className="font-medium">{formData.checkOutDate}</p>
              </div>
            )}
          </div>
        </div>

        {/* Guest Details */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Guest Details</h3>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="numberOfGuests">Number of Guests *</Label>
              <Select
                value={formData.numberOfGuests}
                onValueChange={(value) => handleInputChange('numberOfGuests', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[...Array(10)].map((_, i) => (
                    <SelectItem key={i + 1} value={(i + 1).toString()}>
                      {i + 1} Guest{i > 0 ? 's' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {renderError('numberOfGuests')}
            </div>

            {parseInt(formData.numberOfGuests) > 1 && (
              <div>
                <Label htmlFor="relationshipWithGuests">Relationship with Other Guests *</Label>
                <Select
                  value={formData.relationshipWithGuests}
                  onValueChange={(value) => handleInputChange('relationshipWithGuests', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select relationship" />
                  </SelectTrigger>
                  <SelectContent>
                    {RELATIONSHIP_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {renderError('relationshipWithGuests')}
              </div>
            )}
          </div>
        </div>

        {/* Address Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Address Information</h3>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="city">City / Locality *</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="city"
                  placeholder="Enter your city"
                  value={formData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  className="pl-10"
                />
              </div>
              {renderError('city')}
            </div>

            <div>
              <Label htmlFor="nationality">Nationality *</Label>
              <Input
                id="nationality"
                placeholder="Enter your nationality"
                value={formData.nationality}
                onChange={(e) => handleInputChange('nationality', e.target.value)}
              />
              {renderError('nationality')}
            </div>

            <div>
              <Label htmlFor="state">State *</Label>
              <Input
                id="state"
                placeholder="Enter your state"
                value={formData.state}
                onChange={(e) => handleInputChange('state', e.target.value)}
              />
              {renderError('state')}
            </div>

            <div>
              <Label htmlFor="zipCode">Zip Code *</Label>
              <Input
                id="zipCode"
                placeholder="Enter 6-digit zip code"
                value={formData.zipCode}
                onChange={(e) => handleInputChange('zipCode', e.target.value)}
                maxLength={6}
              />
              {renderError('zipCode')}
            </div>
          </div>
        </div>

        {/* ID Proof */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">ID Proof</h3>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="idCardType">ID Card Type *</Label>
              <Select
                value={formData.idCardType}
                onValueChange={(value) => handleInputChange('idCardType', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select ID type" />
                </SelectTrigger>
                <SelectContent>
                  {ID_CARD_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {renderError('idCardType')}
            </div>

            {formData.idCardType === 'other' && (
              <div>
                <Label htmlFor="idCardTypeOther">Specify ID Type *</Label>
                <Input
                  id="idCardTypeOther"
                  placeholder="Enter ID card type"
                  value={formData.idCardTypeOther}
                  onChange={(e) => handleInputChange('idCardTypeOther', e.target.value)}
                />
                {renderError('idCardTypeOther')}
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="idFile">Upload ID Document *</Label>
            <div className="mt-2">
              <label htmlFor="idFile" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-muted-foreground/25 rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 mb-2 text-muted-foreground" />
                  <p className="mb-2 text-sm text-muted-foreground">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-muted-foreground">JPG, PNG or PDF (MAX. 5MB)</p>
                </div>
                <input
                  id="idFile"
                  type="file"
                  className="hidden"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={handleFileChange}
                />
              </label>
              {formData.idFile && (
                <div className="mt-2 p-2 bg-muted rounded flex items-center space-x-2">
                  <FileText className="w-4 h-4" />
                  <span className="text-sm">{formData.idFile.name}</span>
                </div>
              )}
            </div>
            {renderError('idFile')}
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Emergency Contact (Optional)</h3>
          
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="emergencyContactName">Contact Name</Label>
              <div className="relative">
                <Users className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="emergencyContactName"
                  placeholder="Emergency contact name"
                  value={formData.emergencyContactName}
                  onChange={(e) => handleInputChange('emergencyContactName', e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="emergencyContactEmail">Contact Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="emergencyContactEmail"
                  type="email"
                  placeholder="contact@example.com"
                  value={formData.emergencyContactEmail}
                  onChange={(e) => handleInputChange('emergencyContactEmail', e.target.value)}
                  className="pl-10"
                />
              </div>
              {renderError('emergencyContactEmail')}
            </div>

            <div>
              <Label htmlFor="emergencyContactPhone">Contact Phone</Label>
              <div className="flex">
                <span className="inline-flex items-center px-3 text-sm text-muted-foreground bg-muted border border-r-0 border-input rounded-l-md">
                  +91
                </span>
                <Input
                  id="emergencyContactPhone"
                  type="tel"
                  placeholder="9876543210"
                  value={formData.emergencyContactPhone?.replace('+91', '') || ''}
                  onChange={(e) => handleInputChange('emergencyContactPhone', `+91${e.target.value}`)}
                  className="rounded-l-none"
                />
              </div>
              {renderError('emergencyContactPhone')}
            </div>
          </div>
        </div>

        {/* Terms Agreement */}
        <div className="space-y-4">
          <div className="flex items-start space-x-2">
            <Checkbox
              id="termsAgreed"
              checked={formData.termsAgreed}
              onCheckedChange={(checked) => handleInputChange('termsAgreed', checked)}
            />
            <div className="grid gap-1.5 leading-none">
              <Label
                htmlFor="termsAgreed"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                I agree to the terms and conditions
              </Label>
              <p className="text-xs text-muted-foreground">
                By checking this box, you agree to our terms of service and privacy policy.
              </p>
            </div>
          </div>
          {renderError('termsAgreed')}
        </div>

        {/* Submit Button */}
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full guest-house-gradient"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Completing Check-in...
            </>
          ) : (
            <>
              <CheckCircle className="mr-2 h-4 w-4" />
              Complete Check-in
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );

  const renderSuccessStep = () => (
    <Card className="shadow-xl">
      <CardContent className="text-center p-8">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Check-in Completed!</h2>
        <p className="text-muted-foreground mb-6">
          Your check-in has been successfully processed. Welcome to Toosonj Guest House!
        </p>
        <div className="space-y-2">
          <p className="text-sm">
            <strong>Booking ID:</strong> {bookingId}
          </p>
          <p className="text-sm">
            <strong>Guest Name:</strong> {formData.guestName}
          </p>
        </div>
        <Button
          onClick={() => navigate('/dashboard')}
          className="mt-6"
        >
          Return to Dashboard
        </Button>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p>Loading booking details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Toosonj Guest House</h1>
          <p className="text-muted-foreground">Guest Check-in Process</p>
        </div>

        {/* Content based on current step */}
        {currentStep === 1 && renderBookingIdStep()}
        {currentStep === 2 && renderFormStep()}
        {currentStep === 4 && renderSuccessStep()}
      </div>
    </div>
  );
};

export default CheckIn;

