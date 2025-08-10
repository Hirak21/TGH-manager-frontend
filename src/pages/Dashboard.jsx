import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Calendar, 
  Users, 
  DollarSign, 
  TrendingUp, 
  Plus, 
  Clock,
  CheckCircle,
  AlertCircle,
  Building2
} from 'lucide-react';
import { bookingsAPI } from '../lib/api';
import { useToast } from '../components/ui/toast';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalBookings: 0,
    todayCheckIns: 0,
    todayCheckOuts: 0,
    totalRevenue: 0,
    occupancyRate: 0
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { addToast } = useToast();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Fetch recent bookings
      const bookingsResponse = await bookingsAPI.getAll({ 
        limit: 10, 
        page: 1 
      });
      
      const bookings = bookingsResponse.data.data;
      setRecentBookings(bookings);

      // Calculate stats from bookings data
      const today = new Date().toDateString();
      const todayCheckIns = bookings.filter(booking => 
        new Date(booking.checkInDate).toDateString() === today
      ).length;
      
      const todayCheckOuts = bookings.filter(booking => 
        booking.checkOutDate && new Date(booking.checkOutDate).toDateString() === today
      ).length;

      const totalRevenue = bookings.reduce((sum, booking) => sum + booking.totalAmount, 0);

      setStats({
        totalBookings: bookingsResponse.data.total,
        todayCheckIns,
        todayCheckOuts,
        totalRevenue,
        occupancyRate: 75 // This would be calculated based on actual room availability
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      addToast({
        title: 'Error',
        description: 'Failed to load dashboard data',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      'pending': 'secondary',
      'confirmed': 'default',
      'checked-in': 'success',
      'checked-out': 'outline',
      'cancelled': 'destructive'
    };
    
    return (
      <Badge variant={variants[status] || 'secondary'}>
        {status.replace('-', ' ').toUpperCase()}
      </Badge>
    );
  };

  const quickActions = [
    {
      title: 'New Booking',
      description: 'Create a new guest booking',
      icon: Plus,
      action: () => navigate('/dashboard/bookings/new'),
      color: 'bg-blue-500'
    },
    {
      title: 'Check-in Guest',
      description: 'Process guest check-in',
      icon: CheckCircle,
      action: () => navigate('/dashboard/bookings?filter=confirmed'),
      color: 'bg-green-500'
    },
    {
      title: 'Generate Report',
      description: 'Download monthly report',
      icon: TrendingUp,
      action: () => navigate('/dashboard/reports'),
      color: 'bg-purple-500'
    },
    {
      title: 'Manage Services',
      description: 'Add or edit services',
      icon: Building2,
      action: () => navigate('/dashboard/services'),
      color: 'bg-orange-500'
    }
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 bg-muted rounded w-20"></div>
                <div className="h-4 w-4 bg-muted rounded"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-16 mb-2"></div>
                <div className="h-3 bg-muted rounded w-24"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Welcome back!</h1>
        <p className="text-muted-foreground">
          Here's what's happening at Toosonj Guest House today.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover-lift">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalBookings}</div>
            <p className="text-xs text-muted-foreground">
              All time bookings
            </p>
          </CardContent>
        </Card>

        <Card className="hover-lift">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Check-ins</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayCheckIns}</div>
            <p className="text-xs text-muted-foreground">
              Guests arriving today
            </p>
          </CardContent>
        </Card>

        <Card className="hover-lift">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Check-outs</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayCheckOuts}</div>
            <p className="text-xs text-muted-foreground">
              Guests departing today
            </p>
          </CardContent>
        </Card>

        <Card className="hover-lift">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{stats.totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              From all bookings
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {quickActions.map((action, index) => {
          const Icon = action.icon;
          return (
            <Card key={index} className="hover-lift cursor-pointer" onClick={action.action}>
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className={`w-12 h-12 rounded-lg ${action.color} flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{action.title}</h3>
                    <p className="text-sm text-muted-foreground">{action.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent Bookings */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Bookings</CardTitle>
              <CardDescription>Latest booking activities</CardDescription>
            </div>
            <Button 
              variant="outline" 
              onClick={() => navigate('/dashboard/bookings')}
            >
              View All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentBookings.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No bookings yet</h3>
              <p className="text-muted-foreground mb-4">
                Start by creating your first booking
              </p>
              <Button onClick={() => navigate('/dashboard/bookings/new')}>
                <Plus className="w-4 h-4 mr-2" />
                Create Booking
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {recentBookings.slice(0, 5).map((booking) => (
                <div key={booking._id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <Users className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold">{booking.guest.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {booking.bookingId} • {booking.guest.email}
                      </p>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(booking.bookingStatus)}
                      <span className="text-sm font-medium">₹{booking.totalAmount}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(booking.checkInDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;

