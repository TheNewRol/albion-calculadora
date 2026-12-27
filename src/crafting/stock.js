let STOCK = store.read("albion-stock", {});
const saveStock = () => {
  store.write("albion-stock", STOCK);
};
