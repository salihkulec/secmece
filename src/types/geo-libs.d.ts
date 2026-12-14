// d3-geo ve topojson-client için minimal tip tanımı (@types kurmaya gerek kalmasın diye)
declare module "d3-geo" {
  export function geoNaturalEarth1(): any;
  export function geoPath(projection?: any): any;
}
declare module "topojson-client" {
  export function feature(topology: any, object: any): any;
}
