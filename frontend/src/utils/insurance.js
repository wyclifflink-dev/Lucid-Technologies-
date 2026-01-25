// Insurance configuration and helpers

export const INSURANCE_RATES = {
  perishable: 0.03, // 3%
  fragile: 0.03, // 3%
  ordinary: 0.015 // 1.5%
};

export const COMPENSATION_RATE = 0.90; // 90% of declared value

export const ITEM_CATEGORIES = {
  perishable: ['Food & Beverages', 'Groceries', 'Fresh Produce'],
  fragile: ['Electronics', 'Phones & Tablets', 'Computers', 'Glassware'],
  ordinary: ['Fashion', 'Books', 'Sports', 'Toys & Games', 'Furniture']
};

// Determine insurance category for a product
export const getInsuranceCategory = (category) => {
  for (const [insuranceType, categories] of Object.entries(ITEM_CATEGORIES)) {
    if (categories.some(cat => category.includes(cat))) {
      return insuranceType;
    }
  }
  return 'ordinary'; // Default
};

// Calculate insurance premium
export const calculateInsurancePremium = (cartItems) => {
  let perishableValue = 0;
  let fragileValue = 0;
  let ordinaryValue = 0;

  cartItems.forEach(item => {
    const itemValue = item.price * item.quantity;
    const category = getInsuranceCategory(item.category);
    
    switch (category) {
      case 'perishable':
        perishableValue += itemValue;
        break;
      case 'fragile':
        fragileValue += itemValue;
        break;
      default:
        ordinaryValue += itemValue;
    }
  });

  const premium = (
    (perishableValue * INSURANCE_RATES.perishable) +
    (fragileValue * INSURANCE_RATES.fragile) +
    (ordinaryValue * INSURANCE_RATES.ordinary)
  );

  return {
    premium: Math.round(premium),
    breakdown: {
      perishable: { value: perishableValue, premium: Math.round(perishableValue * INSURANCE_RATES.perishable) },
      fragile: { value: fragileValue, premium: Math.round(fragileValue * INSURANCE_RATES.fragile) },
      ordinary: { value: ordinaryValue, premium: Math.round(ordinaryValue * INSURANCE_RATES.ordinary) }
    },
    totalCoverage: perishableValue + fragileValue + ordinaryValue,
    compensation: Math.round((perishableValue + fragileValue + ordinaryValue) * COMPENSATION_RATE)
  };
};

// Generate policy number
export const generatePolicyNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  return `EPH-INS-${timestamp}-${random}`;
};

// Mock Insurance Provider API
export const InsuranceAPI = {
  // Purchase insurance policy
  purchasePolicy: async (policyData) => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Mock API response
    const policyNumber = generatePolicyNumber();
    const policy = {
      policyNumber,
      status: 'active',
      issueDate: new Date().toISOString(),
      expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
      ...policyData,
      provider: 'EPH Insurance Partners Ltd',
      coverageStartDate: new Date().toISOString(),
      policyDocument: `https://insurance.eph.co.ke/policy/${policyNumber}.pdf`
    };

    // Store in localStorage (simulating API storage)
    const policies = JSON.parse(localStorage.getItem('insurancePolicies') || '[]');
    policies.push(policy);
    localStorage.setItem('insurancePolicies', JSON.stringify(policies));

    return {
      success: true,
      policy,
      message: 'Insurance policy purchased successfully'
    };
  },

  // Send email notification (mock)
  sendPolicyEmail: async (email, policy) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    console.log('=== INSURANCE POLICY EMAIL ===');
    console.log(`To: ${email}`);
    console.log(`Subject: Your EPH Insurance Policy - ${policy.policyNumber}`);
    console.log('Body:');
    console.log(`Dear Customer,`);
    console.log(`\nYour insurance policy has been issued successfully.`);
    console.log(`\nPolicy Details:`);
    console.log(`- Policy Number: ${policy.policyNumber}`);
    console.log(`- Coverage Amount: KSh ${policy.declaredValue.toLocaleString()}`);
    console.log(`- Compensation: KSh ${policy.compensationAmount.toLocaleString()} (90% of declared value)`);
    console.log(`- Premium Paid: KSh ${policy.premium.toLocaleString()}`);
    console.log(`- Valid From: ${new Date(policy.coverageStartDate).toLocaleDateString()}`);
    console.log(`- Valid Until: ${new Date(policy.expiryDate).toLocaleDateString()}`);
    console.log(`\nOrder Reference: ${policy.orderReference}`);
    console.log(`\nYour policy document: ${policy.policyDocument}`);
    console.log('==============================');

    return { success: true, messageId: 'msg-' + Math.random().toString(36).substr(2, 9) };
  },

  // Verify policy status
  verifyPolicy: async (policyNumber) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const policies = JSON.parse(localStorage.getItem('insurancePolicies') || '[]');
    const policy = policies.find(p => p.policyNumber === policyNumber);
    
    if (policy) {
      return { success: true, policy, verified: true };
    }
    
    return { success: false, verified: false, message: 'Policy not found' };
  }
};