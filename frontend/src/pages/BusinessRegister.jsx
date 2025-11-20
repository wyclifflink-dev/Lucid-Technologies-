import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { toast } from '../hooks/use-toast';
import { mockIndustries } from '../mock';
import { Package, Check } from 'lucide-react';

const BusinessRegister = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    businessName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
    city: '',
    industry: '',
    shippingModel: 'direct',
    description: ''
  });

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNext = () => {
    if (step === 1) {
      if (!formData.businessName || !formData.email || !formData.password) {
        toast({
          title: 'Missing Information',
          description: 'Please fill in all required fields',
          variant: 'destructive'
        });
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        toast({
          title: 'Password Mismatch',
          description: 'Passwords do not match',
          variant: 'destructive'
        });
        return;
      }
    }
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.industry || !formData.shippingModel) {
      toast({
        title: 'Missing Information',
        description: 'Please complete all required fields',
        variant: 'destructive'
      });
      return;
    }

    // Mock registration
    const mockUser = {
      id: Math.random().toString(36).substr(2, 9),
      email: formData.email,
      name: formData.businessName,
      role: 'business',
      token: 'mock-jwt-token-' + Math.random().toString(36).substr(2, 9),
      businessInfo: {
        industry: formData.industry,
        shippingModel: formData.shippingModel,
        status: 'pending'
      }
    };

    register(mockUser);
    toast({
      title: 'Registration Submitted',
      description: 'Your business registration is pending approval'
    });

    navigate('/business/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Card>
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-orange-600 rounded-full flex items-center justify-center">
                <Package className="h-8 w-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold">Business Registration</CardTitle>
            <p className="text-gray-600 mt-2">Join EPH and grow your business</p>

            {/* Progress Steps */}
            <div className="flex items-center justify-center gap-2 mt-6">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      s < step
                        ? 'bg-green-600 text-white'
                        : s === step
                        ? 'bg-orange-600 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {s < step ? <Check className="h-5 w-5" /> : s}
                  </div>
                  {s < 3 && <div className="w-12 h-1 bg-gray-200 mx-1" />}
                </div>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              {/* Step 1: Basic Information */}
              {step === 1 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
                  
                  <div>
                    <Label htmlFor="businessName">Business Name *</Label>
                    <Input
                      id="businessName"
                      name="businessName"
                      value={formData.businessName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">Business Email *</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="password">Password *</Label>
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="confirmPassword">Confirm Password *</Label>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <Button
                    type="button"
                    onClick={handleNext}
                    className="w-full bg-orange-600 hover:bg-orange-700"
                  >
                    Next
                  </Button>
                </div>
              )}

              {/* Step 2: Contact & Location */}
              {step === 2 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold mb-4">Contact & Location</h3>

                  <div>
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="0712345678"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="address">Business Address *</Label>
                    <Textarea
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      rows={2}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="description">Business Description</Label>
                    <Textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Tell us about your business..."
                      rows={3}
                    />
                  </div>

                  <div className="flex gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleBack}
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button
                      type="button"
                      onClick={handleNext}
                      className="flex-1 bg-orange-600 hover:bg-orange-700"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}

              {/* Step 3: Business Details */}
              {step === 3 && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold mb-4">Business Details</h3>

                  <div>
                    <Label>Industry *</Label>
                    <Select value={formData.industry} onValueChange={(value) => setFormData({ ...formData, industry: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your industry" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockIndustries.map((industry) => (
                          <SelectItem key={industry} value={industry}>
                            {industry}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="mb-3 block">Shipping & Fulfillment Model *</Label>
                    <RadioGroup
                      value={formData.shippingModel}
                      onValueChange={(value) => setFormData({ ...formData, shippingModel: value })}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-gray-50">
                          <RadioGroupItem value="direct" id="direct" className="mt-1" />
                          <Label htmlFor="direct" className="cursor-pointer flex-1">
                            <p className="font-medium">Direct Shipping Only</p>
                            <p className="text-sm text-gray-600 mt-1">
                              You handle all warehousing and ship products directly to customers
                            </p>
                          </Label>
                        </div>

                        <div className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-gray-50">
                          <RadioGroupItem value="warehousing" id="warehousing" className="mt-1" />
                          <Label htmlFor="warehousing" className="cursor-pointer flex-1">
                            <p className="font-medium">EPH Warehousing Only</p>
                            <p className="text-sm text-gray-600 mt-1">
                              We store your products and handle all fulfillment
                            </p>
                          </Label>
                        </div>

                        <div className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-gray-50">
                          <RadioGroupItem value="both" id="both" className="mt-1" />
                          <Label htmlFor="both" className="cursor-pointer flex-1">
                            <p className="font-medium">Both Options</p>
                            <p className="text-sm text-gray-600 mt-1">
                              Flexible model - choose per product between direct shipping or EPH warehousing
                            </p>
                          </Label>
                        </div>
                      </div>
                    </RadioGroup>
                  </div>

                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-sm text-blue-900">
                      <strong>Note:</strong> Your registration will be reviewed by our team. 
                      You'll receive an email once your business is approved.
                    </p>
                  </div>

                  <div className="flex gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleBack}
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1 bg-orange-600 hover:bg-orange-700"
                    >
                      Submit Registration
                    </Button>
                  </div>
                </div>
              )}
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-600">
                Already have an account?{' '}
                <Link to="/login" className="text-orange-600 hover:text-orange-700 font-medium">
                  Login
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default BusinessRegister;
