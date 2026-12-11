function isSafeMinorAmount(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function paiseToRupees(minor) {
  return Number(minor / 100).toFixed(2);
}

module.exports = { isSafeMinorAmount, paiseToRupees };

