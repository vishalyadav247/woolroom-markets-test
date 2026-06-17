class AddressesDrawer extends Drawer {}
customElements.define('addresses-drawer', AddressesDrawer);

class AddressDrawerButton extends DrawerButton {
  handleClick() {
    let action = (this.dataset.action) ? this.dataset.action : 'open';
    let addressAction = (this.innerText.toLowerCase().indexOf('edit') >= 0) ? 'edit' : 'add';
    this.drawer.classList.remove('drawer--edit-address','drawer--add-address');
    this.drawer.classList.add(`drawer--${addressAction}-address`);
    this.drawer.querySelector('.address-list .active')?.classList.remove('active');

    if (addressAction === 'edit') {
      this.drawer.querySelector(`#EditAddress_${this.dataset.addressId}`)?.classList.add('active');
    }

    if (action === 'open') {
      this.drawer.open();
    } else {
      this.drawer.close();
    }
  }
}

customElements.define('address-button', AddressDrawerButton);
