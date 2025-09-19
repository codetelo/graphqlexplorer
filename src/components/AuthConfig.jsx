import { useState } from "react";
import { Input } from "./Input";
import { KeyIcon, EyeIcon, EyeSlashIcon } from "./Icons";

export const AuthConfig = ({ authConfig, onAuthConfigChange }) => {
  const [showToken, setShowToken] = useState(false);

  const handleAuthTypeChange = (type) => {
    onAuthConfigChange({
      ...authConfig,
      type: type,
      token: "",
      username: "",
      password: "",
      headers: {}
    });
  };

  const handleTokenChange = (token) => {
    onAuthConfigChange({
      ...authConfig,
      token: token
    });
  };

  const handleHeaderChange = (key, value) => {
    onAuthConfigChange({
      ...authConfig,
      headers: {
        ...authConfig.headers,
        [key]: value
      }
    });
  };

  const removeHeader = (key) => {
    const newHeaders = { ...authConfig.headers };
    delete newHeaders[key];
    onAuthConfigChange({
      ...authConfig,
      headers: newHeaders
    });
  };

  return (
    <div className="w-full max-w-lg mx-auto mb-6">
      <h3 className="text-white text-lg font-semibold mb-4">Authentication</h3>
      
      {/* Auth Type Selection */}
      <div className="mb-4">
        <label className="block text-gray-300 text-sm font-medium mb-2">
          Authentication Type
        </label>
        <div className="flex space-x-2">
          {[
            { value: "none", label: "None" },
            { value: "bearer", label: "Bearer Token" },
            { value: "basic", label: "Basic Auth" },
            { value: "custom", label: "Custom Headers" }
          ].map((type) => (
            <button
              key={type.value}
              onClick={() => handleAuthTypeChange(type.value)}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                authConfig.type === type.value
                  ? "bg-blue-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bearer Token */}
      {authConfig.type === "bearer" && (
        <div className="mb-4">
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Bearer Token
          </label>
          <div className="relative">
            <Input
              type={showToken ? "text" : "password"}
              value={authConfig.token}
              onChange={(e) => handleTokenChange(e.target.value)}
              placeholder="Enter your bearer token"
              prefix={<KeyIcon />}
              suffix={
                <button
                  type="button"
                  onClick={() => setShowToken(!showToken)}
                  className="text-gray-400 hover:text-gray-300"
                >
                  {showToken ? <EyeSlashIcon /> : <EyeIcon />}
                </button>
              }
            />
          </div>
        </div>
      )}

      {/* Basic Auth */}
      {authConfig.type === "basic" && (
        <div className="space-y-4">
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              Username
            </label>
            <Input
              type="text"
              value={authConfig.username}
              onChange={(e) => onAuthConfigChange({
                ...authConfig,
                username: e.target.value
              })}
              placeholder="Enter username"
            />
          </div>
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              Password
            </label>
            <Input
              type="password"
              value={authConfig.password}
              onChange={(e) => onAuthConfigChange({
                ...authConfig,
                password: e.target.value
              })}
              placeholder="Enter password"
            />
          </div>
        </div>
      )}

      {/* Custom Headers */}
      {authConfig.type === "custom" && (
        <div className="space-y-4">
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              Custom Headers
            </label>
            {Object.entries(authConfig.headers).map(([key, value]) => (
              <div key={key} className="flex space-x-2 mb-2">
                <Input
                  type="text"
                  value={key}
                  onChange={(e) => handleHeaderChange(e.target.value, value)}
                  placeholder="Header name"
                  className="flex-1"
                />
                <Input
                  type="text"
                  value={value}
                  onChange={(e) => handleHeaderChange(key, e.target.value)}
                  placeholder="Header value"
                  className="flex-1"
                />
                <button
                  onClick={() => removeHeader(key)}
                  className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded text-sm"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              onClick={() => handleHeaderChange(`header-${Object.keys(authConfig.headers).length + 1}`, "")}
              className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-sm"
            >
              Add Header
            </button>
          </div>
        </div>
      )}
    </div>
  );
}; 