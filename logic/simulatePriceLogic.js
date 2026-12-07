export function simulatePriceChanges(variants, ruleType, discountValue) {
  return variants.map((variant) => {
    const base = parseFloat(variant.price);
    const compare = parseFloat(variant.compare_at_price);
    let newPrice = !isNaN(base) ? base.toFixed(2) : null;
    let explanation = '';
    let keepCompare = compare;

        // Archived products → show as skipped in the simulation
    if (String(variant.status).toUpperCase() === 'ARCHIVED') {
      return {
        ...variant,
        simulated_price: newPrice,
        explanation: '⚠️ Product is archived, skipped.',
      };
    }

    switch (ruleType) {
      case 'base_percentage':
        newPrice = (base * (1 - discountValue / 100)).toFixed(2);
        explanation = `💸 Base = Base - ${discountValue}%`;
        break;

      case 'base_fixed':
         newPrice = parseFloat(discountValue).toFixed(2);
        explanation = `💸 Base = Fixed Price ${discountValue}`;
        break;

      case 'copy_to_compare':
        if (!compare || isNaN(compare)) {
        // We update the actual 'compare' variable, not just a temporary one
          newPrice = base.toFixed(2); 
          explanation = '📝 Compare-at was empty → Copied from base';
        } else {
          explanation = '✅ Compare-at already exists, skipped';
        }
  
        // Base price stays the same
        newPrice = base.toFixed(2);
       break;

      case 'copy_to_base':
         // 1. Check if the base and compare prices are already the same.
          if (base == compare) {
            newPrice = base.toFixed(2);
            explanation = '⚠️ Base and Compare-at prices are already the same, skipped.';
            // We don't need to change newPrice or newCompareAtPrice since they are already effectively set by 'base' and 'compare'.
          } 
        // 2. Check if a compare price exists to copy from.
          else if (compare) {
            // Only execute copy if they are different AND 'compare' exists.
            newPrice = compare.toFixed(2);
            explanation = '💸 Base price copied from Compare-at price.'; 
          } 
        // 3. Fallback if 'compare' price is missing.
          else {
            newPrice = base.toFixed(2); // Retain existing base price
            explanation = '⚠️ No compare-at price, skipped.';
          }
        break;
        

         case 'compare_percentage': {

    // Validate prices
    if (
      compare == null ||
      compare <= 0 ||
      isNaN(compare) ||
      base == null ||
      isNaN(base)
    ) {

      explanation =
        '⚠️ Invalid, missing, or zero Compare-at Price. Skipped.';

      break;
    }


    // Work out the current discount (0 if not discounted), rounded to 2 decimals
    const currentDiscountPercentage = Number(
      (compare > base ? ((compare - base) / compare) * 100 : 0).toFixed(2)
    );


    // Already discounted by the same or more than what I entered → skip
    if (currentDiscountPercentage >= discountValue) {

      explanation =
        `⚠️ Already discounted by ${currentDiscountPercentage.toFixed(2)}% (${discountValue}% or more), skipped.`;

      break;
    }


    // Apply discount (always from the original Compare-at Price)
    newPrice =
      (compare * (1 - discountValue / 100)).toFixed(2);


    if (currentDiscountPercentage > 0) {

      explanation =
        `✅ Was ${currentDiscountPercentage.toFixed(2)}% off. Updated to ${discountValue}% off Compare-at Price.`;

    } else {

      explanation =
        `✅ No existing discount. Applied ${discountValue}% discount to Compare-at Price.`;

    }

    break;
  }

        case 'compare_fixed': {

    const amount = parseFloat(discountValue);

    // Compare-at must exist
    if (compare == null || compare <= 0 || isNaN(compare) || isNaN(base) || isNaN(amount)) {
      explanation = '⚠️ No valid Compare-at Price, skipped.';
      break;
    }

    // Current discount amount (0 if not discounted)
    const currentDiscountAmount = Number(
      (compare > base ? compare - base : 0).toFixed(2)
    );

    // Already discounted by the same or more → skip
    if (currentDiscountAmount >= amount) {
      explanation = `⚠️ Already discounted by ${currentDiscountAmount.toFixed(2)} (${amount} or more), skipped.`;
      break;
    }

    // New price must stay above 0
    if (compare - amount <= 0) {
      explanation = `⚠️ Discount of ${amount} would make price 0 or less, skipped.`;
      break;
    }

    // Apply fixed reduction (always from Compare-at)
    newPrice = (compare - amount).toFixed(2);
    newCompareAtPrice = compare.toFixed(2);

    explanation = currentDiscountAmount > 0
      ? `✅ Was ${currentDiscountAmount.toFixed(2)} off. Updated to ${amount} off Compare-at Price.`
      : `💸 Base = Compare-at - ${amount}`;

    break;
  }

        
      default:
        newPrice = base.toFixed(2);
        explanation = '❓ Unknown rule type';
    }

    return {
      ...variant,
      simulated_price: newPrice,
      explanation,
    };
  });
}
