import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  Download, 
  Calendar, 
  TrendingUp, 
  Users, 
  DollarSign,
  FileText,
  Loader2,
  BarChart3,
  PieChart
} from 'lucide-react';
import { reportsAPI } from '../lib/api';
import { useToast } from '../components/ui/toast';

const Reports = () => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [reportSummary, setReportSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const { addToast } = useToast();

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  useEffect(() => {
    fetchReportSummary();
  }, [selectedMonth, selectedYear]);

  const fetchReportSummary = async () => {
    try {
      setIsLoading(true);
      const response = await reportsAPI.getMonthlyReport({
        month: selectedMonth,
        year: selectedYear
      });
      
      // Since the API returns Excel file, we need to use the summary endpoint
      const summaryResponse = await fetch(`${import.meta.env.VITE_API_URL}/reports/summary?month=${selectedMonth}&year=${selectedYear}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (summaryResponse.ok) {
        const summaryData = await summaryResponse.json();
        setReportSummary(summaryData.data);
      }
    } catch (error) {
      console.error('Error fetching report summary:', error);
      addToast({
        title: 'Error',
        description: 'Failed to load report summary',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const downloadReport = async () => {
    try {
      setIsDownloading(true);
      
      const response = await fetch(`${import.meta.env.VITE_API_URL}/reports/monthly?month=${selectedMonth}&year=${selectedYear}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to download report');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `monthly-report-${selectedYear}-${selectedMonth.toString().padStart(2, '0')}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      addToast({
        title: 'Download Complete',
        description: 'Monthly report has been downloaded successfully',
        variant: 'success'
      });
    } catch (error) {
      console.error('Download error:', error);
      addToast({
        title: 'Download Failed',
        description: 'Failed to download the report. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const getStatusBadge = (status, count) => {
    const variants = {
      'paid': 'default',
      'partial': 'secondary',
      'pending': 'destructive',
      'confirmed': 'default',
      'checked-in': 'default',
      'checked-out': 'outline',
      'cancelled': 'destructive'
    };
    
    return (
      <div className="flex items-center justify-between">
        <span className="capitalize">{status.replace('-', ' ')}</span>
        <Badge variant={variants[status] || 'secondary'}>
          {count}
        </Badge>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">
          Generate and download monthly reports for your guest house
        </p>
      </div>

      {/* Report Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="w-5 h-5" />
            <span>Monthly Report</span>
          </CardTitle>
          <CardDescription>
            Select month and year to generate detailed booking reports
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Month</label>
              <Select
                value={selectedMonth.toString()}
                onValueChange={(value) => setSelectedMonth(parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month) => (
                    <SelectItem key={month.value} value={month.value.toString()}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Year</label>
              <Select
                value={selectedYear.toString()}
                onValueChange={(value) => setSelectedYear(parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={downloadReport}
              disabled={isDownloading}
              className="guest-house-gradient"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Download Excel
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Report Summary */}
      {isLoading ? (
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
      ) : reportSummary ? (
        <>
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="hover-lift">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{reportSummary.totalBookings}</div>
                <p className="text-xs text-muted-foreground">
                  {months.find(m => m.value === reportSummary.month)?.label} {reportSummary.year}
                </p>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">₹{reportSummary.totalRevenue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">
                  Monthly earnings
                </p>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Booking</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">₹{reportSummary.averageBookingValue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">
                  Per booking value
                </p>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Occupancy Rate</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {reportSummary.totalBookings > 0 ? Math.round((reportSummary.totalBookings / 30) * 100) : 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Monthly average
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Breakdown */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Payment Status Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <PieChart className="w-5 h-5" />
                  <span>Payment Status</span>
                </CardTitle>
                <CardDescription>Breakdown by payment completion</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(reportSummary.paymentStatusBreakdown).map(([status, count]) => (
                  <div key={status}>
                    {getStatusBadge(status, count)}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Booking Status Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5" />
                  <span>Booking Status</span>
                </CardTitle>
                <CardDescription>Breakdown by booking stage</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(reportSummary.bookingStatusBreakdown).map(([status, count]) => (
                  <div key={status}>
                    {getStatusBadge(status, count)}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Report Information */}
          <Alert>
            <FileText className="h-4 w-4" />
            <AlertDescription>
              The Excel report includes detailed information for each booking: Guest Name, Check-in/Check-out Dates, 
              Room Types, Total Amount, and Payment Status. Perfect for accounting and business analysis.
            </AlertDescription>
          </Alert>
        </>
      ) : (
        <Card>
          <CardContent className="text-center py-8">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
            <p className="text-muted-foreground mb-4">
              No bookings found for the selected month and year.
            </p>
            <Button variant="outline" onClick={fetchReportSummary}>
              Refresh Data
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Reports;

