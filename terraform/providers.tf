# Terraform needs to know which "providers" (plugins that talk to a cloud's API)
# it depends on, and which versions. `terraform init` reads this block and
# downloads them.
terraform {
  required_version = ">= 1.5"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

# The azurerm provider authenticates using whatever `az login` set up on your
# machine. The empty features block is required boilerplate.
provider "azurerm" {
  features {}
}
