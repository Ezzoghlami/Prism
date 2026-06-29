import { Component } from '@angular/core';

@Component({
  selector: 'app-stats-overview',
  templateUrl: './stats-overview.component.html',
  styleUrls: ['./stats-overview.component.css']
})
export class StatsOverviewComponent {
  stats = [
    {
      title: 'Active Research Projects',
      value: '21.942',
      unit: 'Active',
      label: 'Projects Conducted',
      color: 'blue',
      chartType: 'bar',
      percentage: 54,
      gaugeLabel: 'Progress'
    },
    {
      title: 'Average Scholarship Budget',
      value: '54.581',
      unit: '€',
      label: 'Financial Grant',
      color: 'red',
      chartType: 'line',
      percentage: 50,
      gaugeLabel: 'Allocation'
    },
    {
      title: 'Successful Graduation Rate',
      value: '24.364',
      unit: 'Total',
      label: 'Degrees Awarded',
      color: 'green',
      chartType: 'area',
      percentage: 72,
      gaugeLabel: 'Success Rate'
    }
  ];
}
