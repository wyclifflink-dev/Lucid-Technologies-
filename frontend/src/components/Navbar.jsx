import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { ShoppingCart, User, Package, LogOut, Search, Heart, RotateCcw, MapPin } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { getCartCount } = useCart();
  const { wishlist } = useWishlist();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${searchQuery}`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <Package className="h-8 w-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">EPH</span>
          </Link>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-lg mx-8">
            <div className="relative w-full">
              <Input
                type="text"
                placeholder="Search products, businesses, or categories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-orange-600 transition-colors"
              >
                <Search className="h-5 w-5" />
              </button>
            </div>
          </form>

          {/* Navigation Items */}
          <div className="flex items-center space-x-4">
            {/* Track Order - Always visible */}
            <Button 
              variant="ghost" 
              onClick={() => navigate('/track')}
              className="hidden sm:flex items-center gap-2"
            >
              <MapPin className="h-4 w-4" />
              Track Order
            </Button>

            {!user ? (
              <>
                <Button variant="ghost" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button onClick={() => navigate('/register')} className="bg-orange-600 hover:bg-orange-700">
                  Sign Up
                </Button>
              </>
            ) : (
              <>
                {/* Wishlist Icon */}
                {user.role === 'customer' && (
                  <button
                    onClick={() => navigate('/wishlist')}
                    className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <Heart className="h-6 w-6 text-gray-700" />
                    {wishlist.length > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {wishlist.length}
                      </span>
                    )}
                  </button>
                )}

                {/* Cart Icon */}
                {user.role === 'customer' && (
                  <button
                    onClick={() => navigate('/cart')}
                    className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <ShoppingCart className="h-6 w-6 text-gray-700" />
                    {getCartCount() > 0 && (
                      <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {getCartCount()}
                      </span>
                    )}
                  </button>
                )}

                {/* User Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center space-x-2 p-2 hover:bg-gray-100 rounded-lg transition-colors">
                      <User className="h-6 w-6 text-gray-700" />
                      <span className="hidden md:block text-sm font-medium text-gray-700">
                        {user.name}
                      </span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => navigate(`/${user.role}/dashboard`)}>
                      <Package className="h-4 w-4 mr-2" />
                      Dashboard
                    </DropdownMenuItem>
                    {user.role === 'customer' && (
                      <>
                        <DropdownMenuItem onClick={() => navigate('/orders')}>
                          <Package className="h-4 w-4 mr-2" />
                          My Orders
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/track')}>
                          <MapPin className="h-4 w-4 mr-2" />
                          Track Order
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/wishlist')}>
                          <Heart className="h-4 w-4 mr-2" />
                          Wishlist
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/returns')}>
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Returns
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuItem onClick={handleLogout}>
                      <LogOut className="h-4 w-4 mr-2" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          </div>
        </div>

        {/* Mobile Search */}
        <form onSubmit={handleSearch} className="md:hidden pb-3">
          <div className="relative">
            <Input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
        </form>
      </div>
    </nav>
  );
};

export default Navbar;