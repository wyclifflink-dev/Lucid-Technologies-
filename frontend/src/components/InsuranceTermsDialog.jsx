import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import { ScrollArea } from '../components/ui/scroll-area';
import { Shield, CheckCircle } from 'lucide-react';

const InsuranceTermsDialog = ({ open, onOpenChange, onAccept, insuranceDetails }) => {
  const [agreed, setAgreed] = useState(false);

  const handleAccept = () => {
    if (agreed) {
      onAccept();
      setAgreed(false);
    }
  };

  const handleClose = () => {
    setAgreed(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-blue-600" />
            Insurance Policy Terms & Conditions
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          <div className="space-y-6">
            {/* Policy Summary */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-blue-900">Policy Summary</h3>
                <div className="text-right">
                  <p className="text-xs text-blue-700">Underwritten by</p>
                  <p className="font-bold text-blue-900">BRITAM INSURANCE</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-blue-700">Coverage Amount:</p>
                  <p className="font-bold text-blue-900">KSh {insuranceDetails?.totalCoverage.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-blue-700">Premium:</p>
                  <p className="font-bold text-blue-900">KSh {insuranceDetails?.premium.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-blue-700">Compensation (if claimed):</p>
                  <p className="font-bold text-blue-900">KSh {insuranceDetails?.compensation.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-blue-700">Coverage Period:</p>
                  <p className="font-bold text-blue-900">30 Days</p>
                </div>
              </div>
            </div>

            {/* Terms and Conditions */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">1. Policy Coverage</h3>
              <p className="text-sm text-gray-700">
                This insurance policy is underwritten by BRITAM INSURANCE and provides coverage for loss, damage, or theft of goods during transit and delivery. 
                Coverage begins when the order is dispatched and ends upon successful delivery or 30 days from purchase date, whichever comes first.
              </p>

              <h3 className="font-semibold text-gray-900">2. Premium Rates</h3>
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                <li>Perishable & Fragile Items: 3% of declared value</li>
                <li>Ordinary Items: 1.5% of declared value</li>
              </ul>

              <h3 className="font-semibold text-gray-900">3. Compensation Terms</h3>
              <p className="text-sm text-gray-700">
                In the event of a valid claim, the policyholder will receive compensation equal to 90% of the declared value 
                of the affected items, up to the maximum coverage amount specified in this policy.
              </p>

              <h3 className="font-semibold text-gray-900">4. What is Covered</h3>
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                <li>Physical loss or damage during transit</li>
                <li>Theft or misappropriation during delivery</li>
                <li>Damage due to accidents or mishandling by carrier</li>
                <li>Weather-related damage during transportation</li>
              </ul>

              <h3 className="font-semibold text-gray-900">5. What is Not Covered</h3>
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                <li>Damage due to improper packaging by sender</li>
                <li>Normal wear and tear</li>
                <li>Inherent defects in the goods</li>
                <li>War, terrorism, or civil unrest</li>
                <li>Nuclear, biological, or chemical contamination</li>
                <li>Consequential or indirect losses</li>
              </ul>

              <h3 className="font-semibold text-gray-900">6. Claims Process</h3>
              <p className="text-sm text-gray-700">
                Claims must be reported within 48 hours of delivery or non-delivery. Evidence including photographs, 
                delivery receipts, and damage reports must be provided. Claims are typically processed within 7-14 business days.
              </p>

              <h3 className="font-semibold text-gray-900">7. Customer Obligations</h3>
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                <li>Provide accurate declared value of goods</li>
                <li>Ensure proper packaging of items</li>
                <li>Report any damage or loss immediately</li>
                <li>Cooperate with investigation if required</li>
              </ul>

              <h3 className="font-semibold text-gray-900">8. Policy Cancellation</h3>
              <p className="text-sm text-gray-700">
                This policy cannot be cancelled once the order has been dispatched. Refund of premium is not available 
                after order shipment has begun.
              </p>

              <h3 className="font-semibold text-gray-900">9. Governing Law</h3>
              <p className="text-sm text-gray-700">
                This policy is issued by BRITAM INSURANCE and is governed by the laws of Kenya. Any disputes shall be resolved in accordance with Kenyan law and regulations governing insurance contracts.
              </p>

              <h3 className="font-semibold text-gray-900">10. Contact Information</h3>
              <div className="text-sm text-gray-700 space-y-1">
                <p><strong>BRITAM INSURANCE</strong></p>
                <p>For claims or inquiries:</p>
                <p>📞 Phone: +254 709 906 000</p>
                <p>📧 Email: insurance@britam.com</p>
                <p>🌐 Website: www.britam.com</p>
                <p className="mt-2 text-xs">
                  Operating Hours: Monday - Friday: 8:00 AM - 5:00 PM | Saturday: 8:00 AM - 1:00 PM<br />
                  24/7 Emergency Claims Hotline: +254 709 906 000
                </p>
              </div>
            </div>

            <div className="bg-green-50 p-4 rounded-lg border border-green-200 mt-6">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-green-900 mb-1">Peace of Mind Protection</h4>
                  <p className="text-sm text-green-800">
                    Your order will be fully protected from dispatch to delivery. In case of any issues, 
                    we've got you covered with fast claim processing and fair compensation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="flex-col sm:flex-row gap-4">
          <div className="flex items-center space-x-2 flex-1">
            <Checkbox
              id="agree-terms"
              checked={agreed}
              onCheckedChange={setAgreed}
            />
            <label
              htmlFor="agree-terms"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              I have read and agree to the terms and conditions
            </label>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleAccept}
              disabled={!agreed}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Accept & Continue
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InsuranceTermsDialog;