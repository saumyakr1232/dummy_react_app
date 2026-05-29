# ACR names must be globally unique across all of Azure and allow only
# letters/numbers. We append a short random suffix so `terraform apply` doesn't
# fail because someone else already took "reactaksacr".
resource "random_string" "suffix" {
  length  = 5
  special = false
  upper   = false
}

# A resource group is just a logical container. Everything below lives inside it,
# so deleting this one group tears the whole environment down cleanly.
resource "azurerm_resource_group" "main" {
  name     = "${var.prefix}-rg"
  location = var.location
}

# The container registry: a private Docker registry where we push our image and
# from which AKS pulls it. "Basic" SKU is the cheapest and fine for learning.
resource "azurerm_container_registry" "main" {
  name                = "${var.prefix}acr${random_string.suffix.result}"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  sku                 = "Basic"
  admin_enabled       = false
}

# The AKS cluster itself. Azure manages the control plane for free; you only pay
# for the worker-node VMs defined in the default node pool.
resource "azurerm_kubernetes_cluster" "main" {
  name                = "${var.prefix}-aks"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  dns_prefix          = "${var.prefix}-aks"

  default_node_pool {
    name       = "default"
    node_count = var.node_count
    vm_size    = var.node_vm_size
  }

  # Give the cluster its own managed identity instead of a password/service
  # principal. Azure rotates the credentials for you.
  identity {
    type = "SystemAssigned"
  }
}

# Let the cluster pull images from our registry WITHOUT storing any password.
# We grant AKS's kubelet identity the built-in "AcrPull" role, scoped to just
# this one registry. This is the clean, modern way to wire ACR + AKS together.
resource "azurerm_role_assignment" "aks_acr_pull" {
  principal_id                     = azurerm_kubernetes_cluster.main.kubelet_identity[0].object_id
  role_definition_name             = "AcrPull"
  scope                            = azurerm_container_registry.main.id
  skip_service_principal_aad_check = true
}
