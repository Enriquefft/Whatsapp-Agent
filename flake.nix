{
  description = "generic Flake for Nextjs.";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flakelight.url = "github:nix-community/flakelight";
  };

  outputs =
    { flakelight, nixpkgs, ... }:
    flakelight ./. {

      inputs.nixpkgs = nixpkgs;
      nixpkgs.config = {
        allowUnfree = true;
      };

      devShell.packages =
        pkgs: with pkgs; [

          bun
          nodejs

          coreutils
          jq
          tmux
          bats

          lefthook
          commitlint-rs

          nodePackages.vercel
          stdenv.cc.cc.lib
          tmux
          ollama
          ngrok

          # Build tools for native Node.js modules (better-sqlite3)
          python314
          nodePackages.node-gyp

        ];

      devShell.env = pkgs: {
        # Skip Playwright host requirements check on NixOS
        PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = "true";
        # Set Python path for node-gyp (required by better-sqlite3)
        PYTHON = "${pkgs.python314}/bin/python3";
      };
    };

}
